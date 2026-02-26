import fs from 'fs';
import path from 'path';
import { chromium } from 'playwright';
import YAML from 'yaml';

const ROOT = process.cwd();
const PROFILE_DIR = path.join(ROOT, '.profile');
const POLICY_PATH = path.join(ROOT, 'policy.yaml');

function loadPolicy() {
  return YAML.parse(fs.readFileSync(POLICY_PATH, 'utf8'));
}

function parseArgs() {
  const idx = process.argv.indexOf('--task');
  return { taskPath: idx >= 0 ? process.argv[idx + 1] : null };
}

async function ensureDir(p) {
  await fs.promises.mkdir(p, { recursive: true });
}

async function screenshot(page, outDir, label) {
  const ts = new Date().toISOString().replace(/[:.]/g, '-');
  const fp = path.join(outDir, `${ts}-${label}.png`);
  try {
    await page.screenshot({ path: fp, fullPage: true });
    return fp;
  } catch {
    return null;
  }
}

async function runTask(taskPath, policy, attempt = 1) {
  const task = JSON.parse(await fs.promises.readFile(taskPath, 'utf8'));
  const outDir = path.join(ROOT, 'logs');
  await ensureDir(outDir);

  const context = await chromium.launchPersistentContext(PROFILE_DIR, {
    headless: true,
    viewport: { width: 1440, height: 900 }
  });

  const page = context.pages()[0] || await context.newPage();
  const log = [];

  try {
    if (task.url) {
      await page.goto(task.url, { waitUntil: 'domcontentloaded', timeout: 60000 });
      log.push({ step: 'goto', url: task.url });
    }

    for (const step of task.steps || []) {
      if (step.kind === 'click') {
        await page.click(step.selector, { timeout: 20000, noWaitAfter: true });
        log.push({ step: 'click', selector: step.selector });
      } else if (step.kind === 'type') {
        await page.fill(step.selector, step.text || '');
        log.push({ step: 'type', selector: step.selector });
      } else if (step.kind === 'wait') {
        await page.waitForTimeout(step.ms || 1000);
        log.push({ step: 'wait', ms: step.ms || 1000 });
      } else if (step.kind === 'checkpoint') {
        const action = step.action || 'unknown';

        if (action === 'verify_cart') {
          const cartIndicators = [
            '#sc-active-cart',
            '[data-name="Active Items"]',
            '.sc-list-item',
            '#sc-subtotal-amount-activecart',
          ];
          let ok = false;
          for (const sel of cartIndicators) {
            if (await page.locator(sel).count() > 0) {
              ok = true;
              break;
            }
          }
          log.push({ step: 'verify_cart', ok });
          await screenshot(page, outDir, ok ? 'cart-verified' : 'cart-not-verified');
          if (!ok) throw new Error('CART_VERIFY_FAILED');
          continue;
        }

        const mustConfirm = (policy.requiresConfirm || []).includes(action);
        if (mustConfirm) {
          await screenshot(page, outDir, `checkpoint-${action}`);
          throw new Error(`CHECKPOINT_REQUIRED:${action}`);
        }
      }
    }

    await screenshot(page, outDir, 'completed');
    await fs.promises.writeFile(path.join(outDir, 'last-run.json'), JSON.stringify({ ok: true, log }, null, 2));
    console.log('TASK_OK');
  } catch (err) {
    const errStr = String(err);
    await screenshot(page, outDir, 'failed');
    await fs.promises.writeFile(path.join(outDir, 'last-run.json'), JSON.stringify({ ok: false, attempt, error: errStr, log }, null, 2));

    // Auto-retry once on browser crash-type failures
    if (attempt < 2 && /Target crashed|Page crashed|browser has been closed/i.test(errStr)) {
      console.error(`RETRYING_AFTER_CRASH attempt=${attempt + 1}`);
      try { await context.close(); } catch {}
      return await runTask(taskPath, policy, attempt + 1);
    }

    console.error(errStr);
    process.exitCode = 1;
  } finally {
    try { await context.close(); } catch {}
  }
}

async function main() {
  const { taskPath } = parseArgs();
  const policy = loadPolicy();

  if (!taskPath) {
    console.log('Web Operator ready. Run with: npm run run-task -- ./tasks/example.json');
    return;
  }

  await runTask(path.resolve(taskPath), policy);
}

main();
