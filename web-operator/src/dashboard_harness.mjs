import { chromium } from 'playwright';

const BASE_URL = process.env.DASHBOARD_BASE_URL || 'http://127.0.0.1:3000';

async function api(path, method = 'GET', body) {
  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers: { 'content-type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${method} ${path} failed: ${res.status} ${JSON.stringify(json)}`);
  return json;
}

async function seedDummyData() {
  const boardCard = await api('/api/board/cards', 'POST', {
    title: 'Dummy overnight card',
    lane: 'inbox',
    cardType: 'task',
    description: 'seeded by dashboard harness',
  });

  await api(`/api/board/cards/${boardCard.data.id}/move`, 'POST', { toLane: 'today' });

  const decision = await api('/api/decisions', 'POST', {
    title: 'Dummy decision for harness',
    confidence: 0.7,
    context: 'harness',
    rationale: 'validate end-to-end flow',
  });

  await api(`/api/decisions/${decision.data.id}/outcomes`, 'POST', {
    outcomeSummary: 'Dummy outcome linked',
    successScore: 0.9,
  });

  await api('/api/feedback/capture', 'POST', {
    contextType: 'manual',
    mode: 'score_1_5',
    rating: 4,
    note: 'dummy feedback captured',
  });
}

async function runBrowserAssertions() {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  await page.goto(BASE_URL, { waitUntil: 'networkidle' });

  const title = await page.title();
  if (!title || !/weather|dashboard|sailing/i.test(title)) {
    throw new Error(`Unexpected page title: ${title}`);
  }

  await page.getByText(/weather|race day/i).first().waitFor({ timeout: 5000 });
  await browser.close();
}

async function main() {
  await seedDummyData();
  await runBrowserAssertions();
  console.log('DASHBOARD_HARNESS_OK');
}

main().catch((err) => {
  console.error('DASHBOARD_HARNESS_FAIL', err.message);
  process.exit(1);
});
