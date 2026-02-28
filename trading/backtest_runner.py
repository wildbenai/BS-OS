from __future__ import annotations

import math
import os
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
from typing import Callable

import requests
from dotenv import load_dotenv

from backtest_models import MODELS

load_dotenv('.env')


@dataclass
class Trade:
    symbol: str
    entry_ts: str
    exit_ts: str
    entry: float
    exit: float
    ret: float


def fetch_alpaca_daily(symbol: str, start: str, end: str) -> list[dict]:
    key = os.getenv('ALPACA_KEY_ID', '')
    sec = os.getenv('ALPACA_SECRET_KEY', '')
    if not key or not sec:
        raise RuntimeError('Missing Alpaca credentials')
    headers = {'APCA-API-KEY-ID': key, 'APCA-API-SECRET-KEY': sec}
    url = 'https://data.alpaca.markets/v2/stocks/bars'
    out = []
    page = None
    while True:
        params = {
            'symbols': symbol,
            'timeframe': '1Day',
            'start': start,
            'end': end,
            'feed': 'iex',
            'limit': 1000,
        }
        if page:
            params['page_token'] = page
        r = requests.get(url, headers=headers, params=params, timeout=30)
        r.raise_for_status()
        js = r.json()
        out.extend((js.get('bars') or {}).get(symbol, []))
        page = js.get('next_page_token')
        if not page:
            break
    return out


def max_drawdown(equity: list[float]) -> float:
    peak = equity[0] if equity else 1.0
    mdd = 0.0
    for x in equity:
        peak = max(peak, x)
        dd = (peak - x) / peak if peak > 0 else 0.0
        mdd = max(mdd, dd)
    return mdd


def run_model(symbol: str, bars: list[dict], model_name: str, slip_bps_each_side: float = 5.0) -> dict:
    fn: Callable = MODELS[model_name]
    o = [float(x['o']) for x in bars]
    h = [float(x['h']) for x in bars]
    l = [float(x['l']) for x in bars]
    c = [float(x['c']) for x in bars]
    t = [x['t'] for x in bars]

    in_pos = 0
    entry = 0.0
    entry_ts = ''
    eq = [1.0]
    trades: list[Trade] = []

    for i in range(len(bars) - 1):
        sig = fn(i, close=c, high=h, low=l)
        if sig == -1:
            sig = in_pos

        px_next = o[i + 1]
        slip = slip_bps_each_side / 10000.0

        if in_pos == 0 and sig == 1:
            entry = px_next * (1 + slip)
            entry_ts = t[i + 1]
            in_pos = 1
        elif in_pos == 1 and sig == 0:
            exit_px = px_next * (1 - slip)
            r = (exit_px / entry) - 1.0
            trades.append(Trade(symbol, entry_ts, t[i + 1], entry, exit_px, r))
            eq.append(eq[-1] * (1 + r))
            in_pos = 0

    if in_pos == 1:
        exit_px = c[-1] * (1 - slip)
        r = (exit_px / entry) - 1.0
        trades.append(Trade(symbol, entry_ts, t[-1], entry, exit_px, r))
        eq.append(eq[-1] * (1 + r))

    wins = [x.ret for x in trades if x.ret > 0]
    losses = [x.ret for x in trades if x.ret <= 0]
    pf = (sum(wins) / abs(sum(losses))) if losses else math.inf
    win_rate = (len(wins) / len(trades)) if trades else 0.0
    total_ret = eq[-1] - 1.0

    return {
        'symbol': symbol,
        'model': model_name,
        'trades': len(trades),
        'win_rate': win_rate,
        'profit_factor': pf,
        'total_return': total_ret,
        'max_drawdown': max_drawdown(eq),
    }


def run_suite(symbols: list[str], years: int = 5) -> list[dict]:
    end = datetime.now(timezone.utc)
    start = end - timedelta(days=365 * years)
    start_s = start.isoformat().replace('+00:00', 'Z')
    end_s = end.isoformat().replace('+00:00', 'Z')

    out = []
    for sym in symbols:
        bars = fetch_alpaca_daily(sym, start_s, end_s)
        if len(bars) < 220:
            continue
        split = int(len(bars) * 0.6)
        oos = bars[split:]
        for m in MODELS.keys():
            res = run_model(sym, oos, m)
            out.append(res)
    return out
