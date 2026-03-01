from __future__ import annotations

import json
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path('/home/ubuntu/.openclaw/workspace/trading')


def _load_json(path: Path):
    if not path.exists():
        return None
    try:
        return json.loads(path.read_text())
    except Exception:
        return None


def _read(path: Path) -> str:
    if not path.exists():
        return "(missing)"
    return path.read_text(errors='ignore')


def main():
    gates = _load_json(ROOT / 'reports' / 'campaign-gates.json') or {}
    slip = _load_json(ROOT / 'reports' / 'slippage-compare.json') or {}

    lines = [
        '# Daily Trading Ops Digest',
        '',
        f"Generated: {datetime.now(timezone.utc).isoformat()}",
        '',
        '## Campaign gates',
    ]

    if gates:
        lines.append(f"- overall_pass: {gates.get('overall_pass')}")
        m = gates.get('metrics', {})
        lines.append(f"- signals/orders/errors: {m.get('signals', 0)}/{m.get('orders', 0)}/{m.get('errors', 0)}")
        lines.append(f"- error_rate: {m.get('error_rate', 0)}")
    else:
        lines.append('- missing campaign gates data')

    lines += ['', '## Slippage stability (avg return)', '- 5bps vs 12bps each side']
    base = (slip.get('base_5bps') or {})
    strict = (slip.get('strict_12bps') or {})
    for model in ['meanrev_atr', 'trend_sma', 'breakout_20']:
        b = (base.get(model) or {}).get('avg_return', 0)
        s = (strict.get(model) or {}).get('avg_return', 0)
        lines.append(f"- {model}: {b:.2%} -> {s:.2%}")

    lines += ['', '## Watchdog (last 24h)', _read(ROOT / 'reports' / 'watchdog.md')]

    out = ROOT / 'reports' / 'daily-digest.md'
    out.write_text('\n'.join(lines) + '\n')
    print(out)


if __name__ == '__main__':
    main()
