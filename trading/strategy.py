from __future__ import annotations


def _sma(values: list[float], n: int) -> float:
    if len(values) < n:
        raise ValueError("not enough data for SMA")
    return sum(values[-n:]) / n


def generate_signal(closes: list[float], fast_window: int, slow_window: int) -> str:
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
