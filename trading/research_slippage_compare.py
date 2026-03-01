from __future__ import annotations

import json
from pathlib import Path
from statistics import mean

from backtest_runner import fetch_alpaca_daily, run_model
from datetime import datetime, timedelta, timezone


SYMBOLS = ['SPY', 'QQQ', 'AAPL', 'MSFT', 'NVDA', 'AMZN']
MODELS = ['meanrev_atr', 'trend_sma', 'breakout_20']


def run_for_slippage(bps: float):
    end = datetime.now(timezone.utc)
    start = end - timedelta(days=365 * 5)
    start_s = start.isoformat().replace('+00:00', 'Z')
    end_s = end.isoformat().replace('+00:00', 'Z')

    out = []
    for s in SYMBOLS:
        bars = fetch_alpaca_daily(s, start_s, end_s)
        if len(bars) < 220:
            continue
        split = int(len(bars) * 0.6)
        oos = bars[split:]
        for m in MODELS:
            r = run_model(s, oos, m, slip_bps_each_side=bps)
            out.append(r)
    return out


def summarize(rows):
    agg = {}
    for m in MODELS:
        rs = [r for r in rows if r['model'] == m]
        if not rs:
            continue
        agg[m] = {
            'avg_return': mean(r['total_return'] for r in rs),
            'avg_mdd': mean(r['max_drawdown'] for r in rs),
            'avg_pf': mean(0 if r['profit_factor'] == float('inf') else r['profit_factor'] for r in rs),
            'trades': sum(r['trades'] for r in rs),
        }
    return agg


def main():
    base = summarize(run_for_slippage(5.0))
    strict = summarize(run_for_slippage(12.0))

    result = {'base_5bps': base, 'strict_12bps': strict}
    outj = Path('/home/ubuntu/.openclaw/workspace/trading/reports/slippage-compare.json')
    outj.parent.mkdir(parents=True, exist_ok=True)
    outj.write_text(json.dumps(result, indent=2))

    lines = ['# Slippage Sensitivity Compare', '', 'Model | Return@5bps | Return@12bps | MDD@5bps | MDD@12bps | Trades']
    lines.append('---|---:|---:|---:|---:|---:')
    for m in MODELS:
        b = base.get(m, {})
        s = strict.get(m, {})
        lines.append(
            f"{m} | {b.get('avg_return',0):.2%} | {s.get('avg_return',0):.2%} | {b.get('avg_mdd',0):.2%} | {s.get('avg_mdd',0):.2%} | {int(b.get('trades',0))}"
        )

    outm = Path('/home/ubuntu/.openclaw/workspace/trading/reports/slippage-compare.md')
    outm.write_text('\n'.join(lines) + '\n')
    print('\n'.join(lines))


if __name__ == '__main__':
    main()
