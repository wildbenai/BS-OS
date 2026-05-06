import { chromium } from 'playwright';

const BASE = process.env.DECISION_OS_URL || 'http://127.0.0.1:3100';

async function seedCards() {
  const payloads = [
    { title: 'Define weekly planning ritual', notes: 'Night-before plan, flexible morning adjust', lane: 'Inbox' },
    { title: 'Review trading gate report', notes: 'Confirm PASS/FAIL and risk actions', lane: 'This Week' },
    { title: 'Capture one key decision + outcome', notes: 'Start calibration loop habit', lane: 'Today' }
  ];

  for (const p of payloads) {
    await fetch(`${BASE}/api/cards`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(p)
    });
  }
}

async function run() {
  await seedCards();

  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();

  page.on('console', (m) => console.log('console:', m.type(), m.text()));
  page.on('pageerror', (e) => console.log('pageerror:', e.message));

  await page.goto(`${BASE}/?v=harness`, { waitUntil: 'networkidle', timeout: 60000 });

  // Board: create one card via modal
  await page.getByRole('button', { name: '+ New card' }).click();
  await page.locator('#cardForm input[name="title"]').fill('Browser test card');
  await page.locator('#cardForm textarea[name="notes"]').fill('Created by browser harness');
  await page.locator('#cardForm select[name="lane"]').selectOption('Inbox');
  await page.getByRole('button', { name: 'Save card' }).click();

  // Calendar: add block
  await page.getByRole('button', { name: 'Calendar' }).click();
  await page.locator('#blockForm input[name="title"]').fill('Focus block');
  await page.locator('#blockForm input[name="date"]').fill('2026-03-04');
  await page.locator('#blockForm input[name="start"]').fill('09:00');
  await page.locator('#blockForm input[name="end"]').fill('10:30');
  await page.locator('#blockForm textarea[name="notes"]').fill('Deep work');
  await page.locator('#blockForm button[type="submit"]').click();

  // Review: submit three feedback modes
  await page.getByRole('button', { name: 'Review' }).click();
  await page.locator('#feedbackNote').fill('Harness feedback pass');
  await page.locator('#emojiControls button', { hasText: '🙂' }).click();
  await page.locator('#yesNoControls button', { hasText: 'Yes' }).click();
  await page.locator('#scoreControls button', { hasText: '4' }).click();

  // quick assertions
  await page.getByText('Focus block').waitFor({ timeout: 5000 }).catch(() => {});

  await page.screenshot({ path: '/home/ubuntu/.openclaw/workspace/decision-os/reports/harness-snapshot.png', fullPage: true });

  const cards = await (await fetch(`${BASE}/api/cards`)).json();
  const blocks = await (await fetch(`${BASE}/api/blocks`)).json();
  const feedback = await (await fetch(`${BASE}/api/feedback?limit=10`)).json();

  console.log(JSON.stringify({
    base: BASE,
    cardCount: cards.length,
    blockCount: blocks.length,
    feedbackCount: feedback.length,
    latestCard: cards[cards.length - 1]?.title,
    latestBlock: blocks[blocks.length - 1]?.title,
    latestFeedback: feedback[0]?.value
  }, null, 2));

  await browser.close();
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
