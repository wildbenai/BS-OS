import fs from 'fs';
import path from 'path';
import { chromium } from 'playwright';

const ROOT = process.cwd();
const PROFILE_DIR = path.join(ROOT, '.profile');
const LOG_DIR = path.join(ROOT, 'logs');

async function ensureDir(p) {
  await fs.promises.mkdir(p, { recursive: true });
}

function ts() {
  return new Date().toISOString().replace(/[:.]/g, '-');
}

async function snap(page, label) {
  const fp = path.join(LOG_DIR, `${ts()}-${label}.png`);
  try { await page.screenshot({ path: fp, fullPage: true }); } catch {}
  return fp;
}

async function tryAddFromProduct(page) {
  const addSel = "#add-to-cart-button, input[name='submit.add-to-cart'], input[name='submit.addToCart']";
  const buyingSel = "#buybox-see-all-buying-choices, a#buybox-see-all-buying-choices, a[href*='offer-listing']";

  // direct add
  const addVisible = await page.locator(addSel).first().isVisible().catch(() => false);
  if (addVisible) {
    await page.click(addSel, { timeout: 10000, noWaitAfter: true });
    await page.waitForTimeout(2200);
    return true;
  }

  // buying options path
  const buyingVisible = await page.locator(buyingSel).first().isVisible().catch(() => false);
  if (buyingVisible) {
    await page.click(buyingSel, { timeout: 10000, noWaitAfter: true });
    await page.waitForTimeout(2200);
    const addVisible2 = await page.locator(addSel).first().isVisible().catch(() => false);
    if (addVisible2) {
      await page.click(addSel, { timeout: 10000, noWaitAfter: true });
      await page.waitForTimeout(2200);
      return true;
    }
  }

  return false;
}

async function verifyCart(page) {
  await page.click('#nav-cart, a#nav-cart', { timeout: 15000, noWaitAfter: true });
  await page.waitForTimeout(2500);
  const ok = await page.locator('.sc-list-item,#sc-active-cart,#sc-subtotal-amount-activecart').count() > 0;
  return ok;
}

async function run(attempt = 1) {
  await ensureDir(LOG_DIR);
  const headless = process.env.WEBOP_HEADLESS === '0' ? false : true;
  const context = await chromium.launchPersistentContext(PROFILE_DIR, {
    headless,
    viewport: { width: 1440, height: 900 }
  });

  const page = context.pages()[0] || await context.newPage();
  const log = [];

  try {
    const searchUrl = 'https://www.amazon.com.au/s?k=white+ankle+socks&rh=p_36%3A-3000';
    await page.goto(searchUrl, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.waitForTimeout(3000);
    log.push({ step: 'goto', url: searchUrl });

    const links = page.locator("a.a-link-normal.s-no-outline");
    const count = await links.count();
    log.push({ step: 'search_results', count });

    let added = false;
    for (let i = 0; i < Math.min(count, 8); i++) {
      const href = await links.nth(i).getAttribute('href');
      if (!href) continue;
      const url = href.startsWith('http') ? href : `https://www.amazon.com.au${href}`;

      await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
      await page.waitForTimeout(1800);
      log.push({ step: 'product_try', index: i + 1, url });

      try {
        const ok = await tryAddFromProduct(page);
        if (ok) {
          log.push({ step: 'added_to_cart', index: i + 1, url });
          added = true;
          break;
        }
      } catch (e) {
        log.push({ step: 'product_error', index: i + 1, error: String(e) });
      }
    }

    if (!added) {
      await snap(page, 'cart-add-failed');
      throw new Error('NO_ADDABLE_PRODUCT_FOUND');
    }

    const cartOk = await verifyCart(page);
    await snap(page, cartOk ? 'cart-verified' : 'cart-not-verified');

    if (!cartOk) throw new Error('CART_VERIFY_FAILED');

    // Stop at payment checkpoint by design
    await fs.promises.writeFile(path.join(LOG_DIR, 'last-run.json'), JSON.stringify({ ok: false, checkpoint: 'payment_submit', log }, null, 2));
    console.log('CHECKPOINT_REQUIRED:payment_submit');
  } catch (err) {
    const e = String(err);
    await fs.promises.writeFile(path.join(LOG_DIR, 'last-run.json'), JSON.stringify({ ok: false, attempt, error: e, log }, null, 2));
    if (attempt < 2 && /Page crashed|Target crashed|browser has been closed/i.test(e)) {
      try { await context.close(); } catch {}
      return run(attempt + 1);
    }
    console.error(e);
    process.exitCode = 1;
  } finally {
    try { await context.close(); } catch {}
  }
}

run();
