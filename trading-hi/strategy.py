from __future__ import annotations


def _sma(values: list[float], n: int) -> float:
    if len(values) < n:
        raise ValueError("not enough data for SMA")
    return sum(values[-n:]) / n


def _atr(high: list[float], low: list[float], close: list[float], n: int = 14) -> float:
    if len(close) < n + 1:
        raise ValueError("not enough data for ATR")
    trs = []
    for i in range(len(close) - n, len(close)):
        prev_c = close[i - 1]
        tr = max(high[i] - low[i], abs(high[i] - prev_c), abs(low[i] - prev_c))
        trs.append(tr)
    return sum(trs) / n


def generate_signal(closes: list[float], highs: list[float] | None = None, lows: list[float] | None = None, fast_window: int = 8, slow_window: int = 21, model_name: str = "trend_sma") -> str:
    if model_name == "meanrev_atr":
        if highs is None or lows is None or len(closes) < 25:
            return "hold"
        m = _sma(closes, 20)
        a = _atr(highs, lows, closes, 14)
        return "buy" if closes[-1] < (m - 1.5 * a) else "hold"

    # default trend_sma
    if len(closes) < max(fast_window, slow_window) + 1:
        return "hold"

    fast_now = _sma(closes, fast_window)
    slow_now = _sma(closes, slow_window)
    fast_prev = sum(closes[-fast_window-1:-1]) / fast_window
    slow_prev = sum(closes[-slow_window-1:-1]) / slow_window

    if fast_prev <= slow_prev and fast_now > slow_now:
        return "buy"
    if fast_prev >= slow_prev and fast_now < slow_now:
        return "sell"
    return "hold"
