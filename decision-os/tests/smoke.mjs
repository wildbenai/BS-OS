import { spawn } from 'node:child_process';

const server = spawn('node', ['server/index.js'], { cwd: process.cwd(), env: { ...process.env, PORT: '3100' } });
server.stdout.on('data', () => {});
server.stderr.on('data', () => {});

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await sleep(1200);

const api = async (path, options = {}, actor = { userId: 'user_owner', groupId: 'group_family' }) => {
  const headers = { 'content-type': 'application/json', 'x-user-id': actor.userId, 'x-group-id': actor.groupId, ...(options.headers || {}) };
  const res = await fetch(`http://127.0.0.1:3100${path}`, { ...options, headers });
  if (!res.ok) throw new Error(`${path} ${res.status}`);
  if (res.status === 204) return null;
  const ct = res.headers.get('content-type') || '';
  if (ct.includes('application/pdf')) return res.arrayBuffer();
  return res.json();
};

try {
  const members = await api('/api/members');
  if (!Array.isArray(members) || !members.length) throw new Error('members missing');
  const memberId = members[0].userId;

  const blockSeries = await api('/api/blocks', { method: 'POST', body: JSON.stringify({ title: 'recurring smoke', date: new Date().toISOString().slice(0,10), start: '09:00', end: '10:00', ownerUserId: memberId, recurrence: { freq: 'daily', interval: 1, count: 3 } }) });
  const first = blockSeries.items?.[0] || blockSeries;
  if (!first?.seriesId) throw new Error('seriesId missing');

  const recurPatch = await api(`/api/calendar/events/${first.id}/recurrence-update`, { method: 'POST', body: JSON.stringify({ scope: 'future', notes: 'future-updated' }) });
  if (!recurPatch.updatedCount || recurPatch.updatedCount < 1) throw new Error('recurrence update failed');

  let denied = false;
  try {
    await api('/api/settings', { method: 'PATCH', body: JSON.stringify({ defaultReviewMode: 'score' }) }, { userId: 'user_placeholder_1', groupId: 'group_family' });
  } catch { denied = true; }
  if (!denied) throw new Error('permissions not enforced for non-owner settings write');

  const weekStart = new Date().toISOString().slice(0, 10);
  const weeklyHtml = await fetch(`http://127.0.0.1:3100/api/print/weekly?weekStart=${weekStart}&memberId=${encodeURIComponent(memberId)}&format=html`, { headers: { 'x-user-id': 'user_owner', 'x-group-id': 'group_family' } }).then((r) => r.text());
  if (!weeklyHtml.includes('SuttonOS') || !weeklyHtml.includes('generated')) throw new Error('weekly print html failed');

  const monthlyResp = await fetch(`http://127.0.0.1:3100/api/print/monthly?month=${weekStart.slice(0,7)}&memberId=${encodeURIComponent(memberId)}`, { headers: { 'x-user-id': 'user_owner', 'x-group-id': 'group_family' } });
  if (![200, 503].includes(monthlyResp.status)) throw new Error(`unexpected monthly print status ${monthlyResp.status}`);

  console.log('smoke ok');
} finally {
  server.kill('SIGTERM');
}
