#!/usr/bin/env bash
set -euo pipefail
cd /home/ubuntu/.openclaw/workspace/trading
source .venv/bin/activate
python watchdog_report.py
python campaign_gates.py > reports/campaign-gates-latest.json
