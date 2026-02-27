from __future__ import annotations

import argparse
import json
from datetime import datetime, timezone
from pathlib import Path


def build_snapshot(lines: list[str], max_lines: int = 120) -> dict:
    # Lightweight compaction: keep most recent lines and simple section bucketing
    recent = lines[-max_lines:]

    buckets = {
        "decisions": [],
        "preferences": [],
        "todos": [],
        "notes": [],
    }

    for ln in recent:
        s = ln.strip()
        low = s.lower()
        if not s:
            continue
        if any(k in low for k in ["decide", "decision", "chosen", "go with", "approved"]):
            buckets["decisions"].append(s)
        elif any(k in low for k in ["prefer", "preference", "style", "tone"]):
            buckets["preferences"].append(s)
        elif any(k in low for k in ["todo", "task", "pending", "[ ]", "next step"]):
            buckets["todos"].append(s)
        else:
            buckets["notes"].append(s)

    # Trim each bucket
    for k, v in buckets.items():
        buckets[k] = v[-20:]

    text = []
    for k in ["decisions", "preferences", "todos", "notes"]:
        if buckets[k]:
            text.append(f"## {k.title()}")
            text.extend([f"- {x}" for x in buckets[k]])

    return {
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "counts": {k: len(v) for k, v in buckets.items()},
        "snapshot_markdown": "\n".join(text),
    }


def main():
    p = argparse.ArgumentParser(description="Build compact state snapshot from a text source")
    p.add_argument("--input", required=True, help="Path to source text (e.g. memory/day file)")
    p.add_argument("--output", default="/home/ubuntu/.openclaw/workspace/rag/state-snapshot.json")
    p.add_argument("--max-lines", type=int, default=120)
    args = p.parse_args()

    src = Path(args.input)
    if not src.exists():
        raise SystemExit(f"Input not found: {src}")

    lines = src.read_text(errors="ignore").splitlines()
    snap = build_snapshot(lines, args.max_lines)

    out = Path(args.output)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(snap, indent=2))

    print(f"snapshot_written={out}")
    print("counts=", snap["counts"])


if __name__ == "__main__":
    main()
