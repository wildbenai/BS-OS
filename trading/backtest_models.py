from __future__ import annotations

from dataclasses import dataclass


def sma(vals: list[float], n: int, i: int) -> float | None:
    if i + 1 < n:
        return None
    w = vals[i - n + 1 : i + 1]
    return sum(w) / n


def atr(high: list[float], low: list[float], close: list[float], n: int, i: int) -> float | None:
    if i == 0 or i < n:
        return None
    trs = []
    for k in range(i - n + 1, i + 1):
        prev_c = close[k - 1]
        tr = max(high[k] - low[k], abs(high[k] - prev_c), abs(low[k] - prev_c))
        trs.append(tr)
    return sum(trs) / n


@dataclass
class ModelConfig:
    name: str


def signal_trend(i: int, close: list[float], **_) -> int:
    f = sma(close, 20, i)
    s = sma(close, 100, i)
    if f is None or s is None:
        return 0
    return 1 if f > s else 0


def signal_meanrev(i: int, close: list[float], high: list[float], low: list[float], **_) -> int:
    m = sma(close, 20, i)
    a = atr(high, low, close, 14, i)
    if m is None or a is None:
        return 0
    return 1 if close[i] < (m - 1.5 * a) else 0


def signal_breakout(i: int, close: list[float], high: list[float], low: list[float], **_) -> int:
    if i < 21:
        return 0
    hh = max(high[i - 20 : i])
    ll = min(low[i - 10 : i])
    if close[i] > hh:
        return 1
    if close[i] < ll:
        return 0
    return -1  # hold prior state


MODELS = {
    "trend_sma": signal_trend,
    "meanrev_atr": signal_meanrev,
    "breakout_20": signal_breakout,
}
