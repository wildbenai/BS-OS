#!/usr/bin/env bash
set -euo pipefail

# Bootstrap skeleton for fresh host reconstruction
# Usage: bash scripts/bootstrap_instance.sh

ROOT="/home/ubuntu/.openclaw/workspace"

echo "[1/6] Verify base tools"
command -v node >/dev/null || { echo "node missing"; exit 1; }
command -v npm >/dev/null || { echo "npm missing"; exit 1; }


echo "[2/6] Install project deps"
cd "$ROOT/decision-os" && npm install
cd "$ROOT/sailing-dashboard" && npm install


echo "[3/6] Ensure decision-os data dir"
mkdir -p "$ROOT/decision-os/data"


echo "[4/6] Validate scripts"
chmod +x "$ROOT/decision-os/scripts/export_store.js" "$ROOT/decision-os/scripts/import_store.js" || true


echo "[5/6] Print service reminders"
echo "- configure/verify sailing-dashboard.service"
echo "- start decision-os: PORT=3100 node decision-os/server/index.js"


echo "[6/6] Cron reminders"
echo "- reapply cron map from ops/ENV_MANIFEST.md"

echo "Bootstrap skeleton complete."
