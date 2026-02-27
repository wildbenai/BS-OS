from __future__ import annotations

import argparse
import json
from collections import defaultdict
from datetime import datetime, timedelta, timezone
from pathlib import Path


def parse_ts(ts: str):
    try:
        return datetime.fromisoformat(ts.replace("Z", "+00:00"))
    except Exception:
        return None


def main():
    p = argparse.ArgumentParser(description="Token usage report from jsonl meter")
    p.add_argument("--input", default="/home/ubuntu/.openclaw/workspace/rag/token-usage.jsonl")
    p.add_argument("--hours", type=int, default=72)
    p.add_argument("--out", default="/home/ubuntu/.openclaw/workspace/rag/token-report.md")
    p.add_argument("--threshold", type=int, default=1200, help="alert threshold per workflow average tokens")
    args = p.parse_args()

    inp = Path(args.input)
    if not inp.exists():
        raise SystemExit("No token usage log yet")

    cutoff = datetime.now(timezone.utc) - timedelta(hours=args.hours)

    per_workflow = defaultdict(lambda: {"count": 0, "tokens": 0, "chars": 0})
    total = 0
    total_tokens = 0

    for line in inp.read_text(errors="ignore").splitlines():
        try:
            rec = json.loads(line)
        except Exception:
            continue
        ts = parse_ts(rec.get("ts", ""))
        if not ts or ts < cutoff:
            continue

        wf = rec.get("workflow", "unknown")
        tok = int(rec.get("prompt_tokens_est", 0))
        ch = int(rec.get("prompt_chars", 0))

        per_workflow[wf]["count"] += 1
        per_workflow[wf]["tokens"] += tok
        per_workflow[wf]["chars"] += ch
        total += 1
        total_tokens += tok

    lines = ["# Token Usage Report", ""]
    lines.append(f"Window: last {args.hours} hours")
    lines.append(f"Records: {total}")
    lines.append(f"Total est tokens: {total_tokens}")
    lines.append("")
    lines.append("## By workflow")

    alerts = []
    for wf, d in sorted(per_workflow.items(), key=lambda x: x[1]["tokens"], reverse=True):
        avg = d["tokens"] / max(d["count"], 1)
        lines.append(f"- {wf}: count={d['count']} total={d['tokens']} avg={avg:.1f}")
        if avg >= args.threshold:
            alerts.append(f"{wf} avg {avg:.1f} >= threshold {args.threshold}")

    if alerts:
        lines.append("")
        lines.append("## Alerts")
        for a in alerts:
            lines.append(f"- ⚠️ {a}")

    out = Path(args.out)
    out.write_text("\n".join(lines) + "\n")

    print(f"report_written={out}")
    print(f"alerts={len(alerts)}")


if __name__ == "__main__":
    main()
