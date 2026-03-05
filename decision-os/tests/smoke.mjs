import { spawn } from 'node:child_process';

const server = spawn('node', ['server/index.js'], { cwd: process.cwd(), env: { ...process.env, PORT: '3100' } });
server.stdout.on('data', () => {});
server.stderr.on('data', () => {});

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await sleep(1200);

const headers = { 'content-type': 'application/json', 'x-user-id': 'user_owner', 'x-group-id': 'group_family' };
const api = async (path, options = {}) => {
  const res = await fetch(`http://127.0.0.1:3100${path}`, { headers, ...options });
  if (!res.ok) throw new Error(`${path} ${res.status}`);
  if (res.status === 204) return null;
  return res.json();
};

try {
  const card = await api('/api/cards', { method: 'POST', body: JSON.stringify({ title: 'smoke card', lane: 'Inbox' }) });
  await api(`/api/cards/${card.id}`, { method: 'PATCH', body: JSON.stringify({ lane: 'Doing' }) });

  const block = await api('/api/blocks', { method: 'POST', body: JSON.stringify({ title: 'smoke event', date: new Date().toISOString().slice(0,10), start: '09:00', end: '10:00' }) });
  await api(`/api/blocks/${block.id}`, { method: 'PATCH', body: JSON.stringify({ start: '10:00', end: '11:00' }) });

  await api(`/api/cards/${card.id}`, { method: 'PATCH', body: JSON.stringify({ lane: 'Done', taskStatus: 'done' }) });
  const queue = await api('/api/review/queue');
  const pending = queue.find((q) => q.cardId === card.id);
  if (!pending) throw new Error('review queue item missing');
  await api('/api/review/respond', { method: 'POST', body: JSON.stringify({ queueId: pending.id, value: '4', note: 'smoke' }) });

  console.log('smoke ok');
} finally {
  server.kill('SIGTERM');
}
