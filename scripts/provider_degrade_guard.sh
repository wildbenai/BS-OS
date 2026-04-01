#!/usr/bin/env bash
set -euo pipefail

# Lightweight detector for repeated upstream/provider failures in recent logs.
# On threshold, sends one concise warning and suggests fallback mode.

STATE=/tmp/provider-degrade-last-alert.txt
COOLDOWN=1800
THRESHOLD=3
NOW=$(date -u +%s)

last=0
[ -f "$STATE" ] && last=$(cat "$STATE" || echo 0)

LOG=$(openclaw channels logs --channel telegram --lines 160 2>/dev/null || true)
COUNT=$(printf '%s' "$LOG" | egrep -io 'server_error|429|rate limit|quota|insufficient' | wc -l | tr -d ' ')

if [ "${COUNT:-0}" -ge "$THRESHOLD" ] && [ $((NOW-last)) -ge $COOLDOWN ]; then
  openclaw message send --channel telegram --target 8165124124 --message "Skippy alert: provider instability pattern detected (error threshold exceeded). Suggesting temporary fallback/cost-save mode for non-critical tasks." >/dev/null 2>&1 || true
  echo "$NOW" > "$STATE"
fi
