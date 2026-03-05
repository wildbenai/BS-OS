#!/usr/bin/env bash
set -euo pipefail

STATE=/tmp/skippy-watchdog-last-alert.txt
NOW=$(date -u +%s)
COOLDOWN=1800

status_json=$(openclaw channels status --probe --json 2>/dev/null || true)

ok=$(python3 - <<'PY'
import json,sys
s=sys.stdin.read().strip()
if not s:
  print('0'); raise SystemExit
try:
  j=json.loads(s)
  t=j.get('channels',{}).get('telegram',{})
  probe=(t.get('probe') or {})
  running=t.get('running')
  print('1' if (running and probe.get('ok') is True) else '0')
except Exception:
  print('0')
PY
<<< "$status_json")

last=0
[ -f "$STATE" ] && last=$(cat "$STATE" || echo 0)

if [ "$ok" != "1" ]; then
  if [ $((NOW-last)) -ge $COOLDOWN ]; then
    openclaw message send --channel telegram --target 8165124124 --message "Skippy status: degraded mode detected (telegram/channel probe issue). I’m auto-recovering and will post when healthy." >/dev/null 2>&1 || true
    echo "$NOW" > "$STATE"
  fi
  exit 0
fi

# recovered message if previously alerted
if [ "$last" != "0" ]; then
  openclaw message send --channel telegram --target 8165124124 --message "Skippy status: recovered and healthy again." >/dev/null 2>&1 || true
  echo 0 > "$STATE"
fi
