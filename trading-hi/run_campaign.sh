#!/usr/bin/env bash
set -euo pipefail
cd /home/ubuntu/.openclaw/workspace/trading
source .venv/bin/activate
python runner.py --once
python campaign_report.py >/dev/null 2>&1 || true
