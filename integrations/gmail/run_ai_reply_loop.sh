#!/usr/bin/env bash
set -euo pipefail

BASE="/home/ubuntu/.openclaw/workspace/integrations/gmail"
LOG="$BASE/ai_reply_loop.log"

cd "$BASE"
. .venv/bin/activate

python ai_reply_loop.py --label AI_REPLY --max 20 >> "$LOG" 2>&1
