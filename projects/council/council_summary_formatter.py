from __future__ import annotations

import json
import sys


def main():
    raw = sys.stdin.read().strip()
    if not raw:
        print("No council inputs provided")
        return
    try:
        data = json.loads(raw)
    except Exception:
        print("Invalid JSON. Expected list of role responses.")
        return

    # expected format: [{"role":"Rook","priority":"...","risk":"...","confidence":0.8,"checkpoint":"..."}, ...]
    priorities = []
    risks = []
    conf = []
    checkpoints = []

    for item in data:
        p = item.get("priority")
        r = item.get("risk")
        c = item.get("confidence")
        cp = item.get("checkpoint")
        if p:
            priorities.append(p)
        if r:
            risks.append(r)
        if isinstance(c, (int, float)):
            conf.append(float(c))
        if cp:
            checkpoints.append(cp)

    uniq_priorities = []
    for p in priorities:
        if p not in uniq_priorities:
            uniq_priorities.append(p)

    uniq_risks = []
    for r in risks:
        if r not in uniq_risks:
            uniq_risks.append(r)

    avg_conf = sum(conf) / len(conf) if conf else 0.0

    lines = ["Council consensus:"]
    for p in uniq_priorities[:3]:
        lines.append(f"- Priority: {p}")
    if uniq_risks:
        lines.append(f"- Avoid: {uniq_risks[0]}")
    lines.append(f"- Confidence: {avg_conf:.2f}")
    if checkpoints:
        lines.append(f"- Next checkpoint: {checkpoints[0]}")

    print("\n".join(lines))


if __name__ == "__main__":
    main()
