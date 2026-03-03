from __future__ import annotations
import json
from pathlib import Path

ROOT = Path('/home/ubuntu/.openclaw/workspace/trading')

def load_json(p: Path):
    if not p.exists():
        return {}
    try:
        return json.loads(p.read_text())
    except Exception:
        return {}

def main():
    gates = load_json(ROOT / 'reports' / 'campaign-gates.json')
    slip = load_json(ROOT / 'reports' / 'slippage-compare.json')

    m = gates.get('metrics', {})
    overall = 'PASS' if gates.get('overall_pass') else 'FAIL'

    b = (slip.get('base_5bps') or {}).get('breakout_20', {})
    s = (slip.get('strict_12bps') or {}).get('breakout_20', {})
    br = b.get('avg_return', 0)
    sr = s.get('avg_return', 0)

    top_risk = f"breakout_20 slippage drag ({br:.2%}->{sr:.2%})"
    rec = 'keep paper/live as configured; cap breakout_20 risk and watch fills'

    text = (
        f"• Gate: {overall} ({m.get('signals',0)} sig / {m.get('orders',0)} orders / {m.get('errors',0)} errors)\n"
        f"• Top risk: {top_risk}\n"
        f"• Today: {rec}"
    )
    out = ROOT / 'reports' / 'daily-digest-compact.txt'
    out.write_text(text)
    print(out)

if __name__ == '__main__':
    main()
