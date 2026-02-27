import fs from 'fs';
import path from 'path';

const ROOT = process.cwd();
const LEDGER_PATH = path.join(ROOT, 'logs', 'action-ledger.jsonl');

export async function logAction(event) {
  await fs.promises.mkdir(path.dirname(LEDGER_PATH), { recursive: true });
  const rec = {
    ts: new Date().toISOString(),
    ...event,
  };
  await fs.promises.appendFile(LEDGER_PATH, JSON.stringify(rec) + '\n', 'utf8');
}
