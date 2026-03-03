#!/usr/bin/env bash
set -euo pipefail
cd /home/ubuntu/.openclaw/workspace/trading
source .venv/bin/activate
python compact_digest.py >/dev/null
MSG=$(cat /home/ubuntu/.openclaw/workspace/trading/reports/daily-digest-compact.txt)
openclaw message send --channel telegram --target 8165124124 --message "$MSG" >/dev/null
