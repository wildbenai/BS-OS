#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const dataFile = path.join(root, 'data', 'store.json');
const outArg = process.argv[2];
const ts = new Date().toISOString().replace(/[:.]/g, '-');
const out = outArg || path.join(root, 'exports', `decision-os-export-${ts}.json`);

if (!fs.existsSync(dataFile)) {
  console.error(`Store not found: ${dataFile}`);
  process.exit(1);
}

const store = JSON.parse(fs.readFileSync(dataFile, 'utf8'));
const payload = {
  schemaVersion: 'decision-os.v0',
  exportedAt: new Date().toISOString(),
  counts: {
    cards: (store.cards || []).length,
    blocks: (store.blocks || []).length,
    feedback: (store.feedback || []).length
  },
  data: store
};

fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, JSON.stringify(payload, null, 2));
console.log(`export_written=${out}`);
