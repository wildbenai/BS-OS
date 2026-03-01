from __future__ import annotations

import json
from collections import Counter
from datetime import datetime, timedelta, timezone
from pathlib import Path

SOURCES = {
    'trading': Path('/home/ubuntu/.openclaw/workspace/trading/logs/audit.jsonl'),
    'trading_hi': Path('/home/ubuntu/.openclaw/workspace/trading-hi/logs/audit.jsonl'),
}


def parse_ts(s: str):
    try:
        return datetime.fromisoformat(s.replace('Z', '+00:00'))
    except Exception:
        return None


def summarize(path: Path, since: datetime):
    c = Counter()
    last_ts = None
    if not path.exists():
        return c, last_ts
    for ln in path.read_text(errors='ignore').splitlines():
        try:
            e = json.loads(ln)
        except Exception:
            continue
        ts = parse_ts(e.get('ts', ''))
        if not ts or ts < since:
            continue
        c[e.get('kind', 'unknown')] += 1
        if last_ts is None or ts > last_ts:
            last_ts = ts
    return c, last_ts


def main(hours: int = 24):
    now = datetime.now(timezone.utc)
    since = now - timedelta(hours=hours)
    lines = [f"# Trading Watchdog ({hours}h)", ""]

    for name, p in SOURCES.items():
        c, last_ts = summarize(p, since)
        lines.append(f"## {name}")
        lines.append(f"- last_event: {last_ts.isoformat() if last_ts else 'none'}")
        for k, v in c.most_common():
            lines.append(f"- {k}: {v}")
        if not c:
            lines.append("- no recent events")
        lines.append("")

    out = Path('/home/ubuntu/.openclaw/workspace/trading/reports/watchdog.md')
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text('\n'.join(lines) + '\n')
    print('\n'.join(lines))


if __name__ == '__main__':
    main()
