#!/usr/bin/env bash
set -euo pipefail

STATE_ALERT=/tmp/skippy-watchdog-last-alert.txt
STATE_FAILS=/tmp/skippy-watchdog-fail-count.txt
NOW=$(date -u +%s)
COOLDOWN=1800
FAIL_THRESHOLD=2

status_json=$(openclaw channels status --probe --json 2>/dev/null || true)

ok=$(printf '%s' "$status_json" | python3 -c 'import json,sys
s=sys.stdin.read().strip()
if not s:
    print("0"); raise SystemExit
try:
    j=json.loads(s)
    t=j.get("channels",{}).get("telegram",{})
    probe=(t.get("probe") or {})
    running=t.get("running")
    print("1" if (running and probe.get("ok") is True) else "0")
except Exception:
    print("0")')

last=0
[ -f "$STATE_ALERT" ] && last=$(cat "$STATE_ALERT" || echo 0)
fails=0
[ -f "$STATE_FAILS" ] && fails=$(cat "$STATE_FAILS" || echo 0)

if [ "$ok" != "1" ]; then
  fails=$((fails+1))
  echo "$fails" > "$STATE_FAILS"
  if [ "$fails" -ge "$FAIL_THRESHOLD" ] && [ $((NOW-last)) -ge $COOLDOWN ]; then
    openclaw message send --channel telegram --target 8165124124 --message "Skippy status: degraded mode detected (telegram/channel probe issue). I’m auto-recovering and will post when healthy." >/dev/null 2>&1 || true
    echo "$NOW" > "$STATE_ALERT"
  fi
  exit 0
fi

# healthy path
if [ "$fails" != "0" ]; then
  echo 0 > "$STATE_FAILS"
fi

# recovered message if previously alerted
if [ "$last" != "0" ]; then
  openclaw message send --channel telegram --target 8165124124 --message "Skippy status: recovered and healthy again." >/dev/null 2>&1 || true
  echo 0 > "$STATE_ALERT"
fi
