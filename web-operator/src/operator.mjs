import fs from 'fs';
import path from 'path';
import { chromium } from 'playwright';
import YAML from 'yaml';
import { logAction } from './action_ledger.mjs';

const ROOT = process.cwd();
const PROFILE_DIR = path.join(ROOT, '.profile');
const POLICY_PATH = path.join(ROOT, 'policy.yaml');
const STATE_PATH = path.join(ROOT, 'logs', 'run-state.json');

function loadPolicy() {
  return YAML.parse(fs.readFileSync(POLICY_PATH, 'utf8'));
}

function parseArgs() {
  const idx = process.argv.indexOf('--task');
  const fresh = process.argv.includes('--fresh');
  return { taskPath: idx >= 0 ? process.argv[idx + 1] : null, fresh };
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

function loadRunState() {
  try {
    return JSON.parse(fs.readFileSync(STATE_PATH, 'utf8'));
  } catch {
    return null;
  }
}

async function saveRunState(state) {
  await ensureDir(path.dirname(STATE_PATH));
  await fs.promises.writeFile(STATE_PATH, JSON.stringify(state, null, 2));
}

async function runTask(taskPath, policy, attempt = 1, resumeFrom = 0) {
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
    if (task.url && resumeFrom === 0) {
      await page.goto(task.url, { waitUntil: 'domcontentloaded', timeout: 60000 });
      log.push({ step: 'goto', url: task.url });
      await logAction({ workflow: 'web_operator', action: 'goto', url: task.url, taskPath });
    }

    for (let i = resumeFrom; i < (task.steps || []).length; i++) {
      const step = task.steps[i];

      if (step.kind === 'click') {
        await page.click(step.selector, { timeout: 20000, noWaitAfter: true });
        log.push({ step: 'click', selector: step.selector, i });
        await logAction({ workflow: 'web_operator', action: 'click', selector: step.selector, taskPath, stepIndex: i });
      } else if (step.kind === 'type') {
        await page.fill(step.selector, step.text || '');
        log.push({ step: 'type', selector: step.selector, i });
        await logAction({ workflow: 'web_operator', action: 'type', selector: step.selector, taskPath, stepIndex: i });
      } else if (step.kind === 'wait') {
        await page.waitForTimeout(step.ms || 1000);
        log.push({ step: 'wait', ms: step.ms || 1000, i });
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
          log.push({ step: 'verify_cart', ok, i });
          await logAction({ workflow: 'web_operator', action: 'verify_cart', ok, taskPath, stepIndex: i });
          await screenshot(page, outDir, ok ? 'cart-verified' : 'cart-not-verified');
          if (!ok) throw new Error('CART_VERIFY_FAILED');
          await saveRunState({ taskPath, nextStep: i + 1, status: 'running' });
          continue;
        }

        const mustConfirm = (policy.requiresConfirm || []).includes(action);
        if (mustConfirm) {
          await screenshot(page, outDir, `checkpoint-${action}`);
          await logAction({ workflow: 'web_operator', action: 'checkpoint_required', checkpoint: action, taskPath, stepIndex: i });
          throw new Error(`CHECKPOINT_REQUIRED:${action}`);
        }
      }

      await saveRunState({ taskPath, nextStep: i + 1, status: 'running' });
    }

    await screenshot(page, outDir, 'completed');
    await fs.promises.writeFile(path.join(outDir, 'last-run.json'), JSON.stringify({ ok: true, log }, null, 2));
    await saveRunState({ taskPath, nextStep: 0, status: 'completed' });
    await logAction({ workflow: 'web_operator', action: 'task_ok', taskPath });
    console.log('TASK_OK');
  } catch (err) {
    const errStr = String(err);
    await screenshot(page, outDir, 'failed');
    await fs.promises.writeFile(path.join(outDir, 'last-run.json'), JSON.stringify({ ok: false, attempt, error: errStr, log }, null, 2));
    await logAction({ workflow: 'web_operator', action: 'task_error', error: errStr, taskPath, attempt });

    if (attempt < 2 && /Target crashed|Page crashed|browser has been closed/i.test(errStr)) {
      console.error(`RETRYING_AFTER_CRASH attempt=${attempt + 1}`);
      try { await context.close(); } catch {}
      const st = loadRunState();
      const resume = st?.taskPath === taskPath ? (st?.nextStep || 0) : 0;
      return await runTask(taskPath, policy, attempt + 1, resume);
    }

    console.error(errStr);
    process.exitCode = 1;
  } finally {
    try { await context.close(); } catch {}
  }
}

async function main() {
  const { taskPath, fresh } = parseArgs();
  const policy = loadPolicy();

  if (!taskPath) {
    console.log('Web Operator ready. Run with: npm run run-task -- ./tasks/example.json');
    return;
  }

  let resumeFrom = 0;
  if (!fresh) {
    const st = loadRunState();
    if (st?.taskPath === path.resolve(taskPath) && st?.status === 'running') {
      resumeFrom = st?.nextStep || 0;
    }
  }

  await runTask(path.resolve(taskPath), policy, 1, resumeFrom);
}

main();
