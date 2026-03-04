#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const dataDir = path.join(root, 'data');
const dataFile = path.join(dataDir, 'store.json');
const inFile = process.argv[2];

if (!inFile) {
  console.error('Usage: node scripts/import_store.js <export.json> [--force]');
  process.exit(1);
}

const force = process.argv.includes('--force');
if (fs.existsSync(dataFile) && !force) {
  console.error('store.json exists. Re-run with --force to overwrite.');
  process.exit(1);
}

const payload = JSON.parse(fs.readFileSync(inFile, 'utf8'));
if (!payload || !payload.data || !Array.isArray(payload.data.cards) || !Array.isArray(payload.data.blocks) || !Array.isArray(payload.data.feedback)) {
  console.error('Invalid export payload format');
  process.exit(1);
}

fs.mkdirSync(dataDir, { recursive: true });
fs.writeFileSync(dataFile, JSON.stringify(payload.data, null, 2));
console.log(`import_ok cards=${payload.data.cards.length} blocks=${payload.data.blocks.length} feedback=${payload.data.feedback.length}`);
