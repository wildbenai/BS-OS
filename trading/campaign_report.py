from __future__ import annotations

import json
from collections import Counter, defaultdict
from datetime import datetime, timedelta, timezone
from pathlib import Path

LOG = Path(__file__).resolve().parent / "logs" / "audit.jsonl"


def parse_ts(s: str):
    try:
        return datetime.fromisoformat(s.replace('Z', '+00:00'))
    except Exception:
        return None


def main(hours: int = 24):
    if not LOG.exists():
        print("No audit log yet")
        return

    cutoff = datetime.now(timezone.utc) - timedelta(hours=hours)
    counts = Counter()
    by_symbol = defaultdict(Counter)

    for ln in LOG.read_text(errors='ignore').splitlines():
        try:
            r = json.loads(ln)
        except Exception:
            continue
        ts = parse_ts(r.get('ts', ''))
        if not ts or ts < cutoff:
            continue
        k = r.get('kind', 'unknown')
        s = r.get('symbol', '-')
        counts[k] += 1
        by_symbol[s][k] += 1

    lines = ["# Trading Campaign Report", "", f"Window: last {hours}h", ""]
    lines.append("## Event counts")
    for k, v in counts.most_common():
        lines.append(f"- {k}: {v}")

    lines.append("")
    lines.append("## By symbol")
    for s, c in sorted(by_symbol.items()):
        parts = ", ".join(f"{k}={v}" for k, v in c.items())
        lines.append(f"- {s}: {parts}")

    out = Path(__file__).resolve().parent / "reports" / "campaign-report.md"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text("\n".join(lines) + "\n")
    print(out)
    print("\n".join(lines))


if __name__ == '__main__':
    main()
