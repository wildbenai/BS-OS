#!/usr/bin/env bash
set -euo pipefail
python3 /home/ubuntu/.openclaw/workspace/ops/fronts_compact.py >/dev/null
MSG=$(cat /home/ubuntu/.openclaw/workspace/ops/fronts-compact.txt)
openclaw message send --channel telegram --target 8165124124 --message "$MSG" >/dev/null
