from __future__ import annotations

import json
from pathlib import Path

from backtest_runner import run_suite


def main():
    symbols = ['SPY', 'QQQ', 'AAPL', 'MSFT', 'NVDA', 'AMZN']
    results = run_suite(symbols, years=5)

    p = Path('logs/backtest-results.json')
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(json.dumps(results, indent=2))

    # aggregate by model
    agg = {}
    for r in results:
        m = r['model']
        a = agg.setdefault(m, {'n': 0, 'trades': 0, 'ret': 0.0, 'mdd': 0.0, 'wr': 0.0, 'pf': 0.0})
        a['n'] += 1
        a['trades'] += r['trades']
        a['ret'] += r['total_return']
        a['mdd'] += r['max_drawdown']
        a['wr'] += r['win_rate']
        a['pf'] += (0 if r['profit_factor'] == float('inf') else r['profit_factor'])

    lines = ['# Backtest Research Summary (OOS 40%, daily bars)', '']
    lines.append('Model | Avg Return | Avg MaxDD | Avg WinRate | Avg ProfitFactor | Total Trades')
    lines.append('---|---:|---:|---:|---:|---:')
    ranked = []
    for m, a in agg.items():
        n = max(1, a['n'])
        row = {
            'model': m,
            'avg_return': a['ret'] / n,
            'avg_mdd': a['mdd'] / n,
            'avg_wr': a['wr'] / n,
            'avg_pf': a['pf'] / n,
            'trades': a['trades'],
        }
        ranked.append(row)

    ranked.sort(key=lambda x: (x['avg_return'] - 0.5 * x['avg_mdd']), reverse=True)

    for r in ranked:
        lines.append(f"{r['model']} | {r['avg_return']:.2%} | {r['avg_mdd']:.2%} | {r['avg_wr']:.1%} | {r['avg_pf']:.2f} | {r['trades']}")

    Path('logs/backtest-summary.md').write_text('\n'.join(lines) + '\n')
    print('\n'.join(lines))


if __name__ == '__main__':
    main()
