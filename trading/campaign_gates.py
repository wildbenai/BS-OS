from __future__ import annotations

import json
from collections import defaultdict
from dataclasses import dataclass
from pathlib import Path


@dataclass
class Gates:
    min_signals: int = 20
    min_orders: int = 3
    max_error_rate: float = 0.10


LOGS = [
    Path('/home/ubuntu/.openclaw/workspace/trading/logs/audit.jsonl'),
    Path('/home/ubuntu/.openclaw/workspace/trading-hi/logs/audit.jsonl'),
]


def load_events() -> list[dict]:
    out = []
    for p in LOGS:
        if not p.exists():
            continue
        for ln in p.read_text(errors='ignore').splitlines():
            try:
                j = json.loads(ln)
                j['_source'] = str(p)
                out.append(j)
            except Exception:
                pass
    return out


def evaluate(events: list[dict], g: Gates):
    by = defaultdict(int)
    for e in events:
        by[e.get('kind', 'unknown')] += 1

    signals = by['signal']
    orders = by['order_submitted']
    errors = by['error']
    total = max(1, len(events))
    error_rate = errors / total

    checks = {
        'signals_min': signals >= g.min_signals,
        'orders_min': orders >= g.min_orders,
        'error_rate_ok': error_rate <= g.max_error_rate,
    }

    overall = all(checks.values())
    return {
        'overall_pass': overall,
        'checks': checks,
        'metrics': {
            'signals': signals,
            'orders': orders,
            'errors': errors,
            'events_total': total,
            'error_rate': round(error_rate, 4),
        },
    }


def main():
    gates = Gates()
    events = load_events()
    res = evaluate(events, gates)

    out = Path('/home/ubuntu/.openclaw/workspace/trading/reports/campaign-gates.json')
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(res, indent=2))

    print(json.dumps(res, indent=2))


if __name__ == '__main__':
    main()
