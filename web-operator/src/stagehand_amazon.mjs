import fs from 'fs';
import path from 'path';
import { Stagehand } from '@browserbasehq/stagehand';

const ROOT = process.cwd();
const LOG_DIR = path.join(ROOT, 'logs');

async function main() {
  await fs.promises.mkdir(LOG_DIR, { recursive: true });

  const modelApiKey = process.env.OPENAI_API_KEY;
  if (!modelApiKey) {
    throw new Error('OPENAI_API_KEY required for Stagehand agent');
  }

  const stagehand = new Stagehand({
    env: 'LOCAL',
    modelName: 'gpt-4.1-mini',
    modelClientOptions: { apiKey: modelApiKey }
  });

  await stagehand.init();
  const page = stagehand.page;

  try {
    await page.goto('https://www.amazon.com.au/s?k=white+ankle+socks&rh=p_36%3A-3000');

    await page.act('Open the first in-stock product result under 30 AUD');
    await page.act('If there is an Add to Cart button, click it. If not, open buying options and add one item to cart.');
    await page.act('Open the cart page.');

    // Verify cart contains at least one line item
    const hasCartItems = await page.extract({
      instruction: 'Return true if cart has at least one item line, else false.',
      schema: { type: 'object', properties: { ok: { type: 'boolean' } }, required: ['ok'] }
    });

    await page.screenshot({ path: path.join(LOG_DIR, 'stagehand-amazon-cart.png') });

    if (!hasCartItems?.ok) {
      throw new Error('CART_VERIFY_FAILED');
    }

    fs.writeFileSync(path.join(LOG_DIR, 'stagehand-last.json'), JSON.stringify({ ok: true, checkpoint: 'payment_submit' }, null, 2));
    console.log('CHECKPOINT_REQUIRED:payment_submit');
  } catch (err) {
    fs.writeFileSync(path.join(LOG_DIR, 'stagehand-last.json'), JSON.stringify({ ok: false, error: String(err) }, null, 2));
    throw err;
  } finally {
    await stagehand.close();
  }
}

main().catch((err) => {
  console.error(String(err));
  process.exit(1);
});
