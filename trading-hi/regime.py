from __future__ import annotations

import math
from dataclasses import dataclass


@dataclass
class Regime:
    mode: str  # normal | risk_off | stop
    size_mult: float
    max_positions: int
    reason: str


def _stdev(xs: list[float]) -> float:
    if len(xs) < 2:
        return 0.0
    m = sum(xs) / len(xs)
    v = sum((x - m) ** 2 for x in xs) / (len(xs) - 1)
    return math.sqrt(max(v, 0.0))


def classify_regime(spy_closes: list[float], breadth_ratio: float, day_pl: float, max_daily_loss: float) -> Regime:
    # Safety first: if daily loss near hard cap, stop trading for the day.
    if day_pl <= -0.85 * abs(max_daily_loss):
        return Regime("stop", 0.0, 0, "daily_loss_guard")

    if len(spy_closes) < 30:
        return Regime("risk_off", 0.5, 1, "insufficient_spy_history")

    rets = []
    for i in range(1, len(spy_closes)):
        p0 = spy_closes[i - 1]
        p1 = spy_closes[i]
        if p0 > 0:
            rets.append((p1 / p0) - 1.0)

    vol = _stdev(rets[-30:])  # realized short-horizon vol proxy

    # Rough vol thresholds for minute bars; tuned for caution not aggression.
    if vol > 0.006 or breadth_ratio < 0.35:
        return Regime("risk_off", 0.4, 1, f"high_vol_or_weak_breadth vol={vol:.4f} breadth={breadth_ratio:.2f}")

    if vol < 0.002 and breadth_ratio > 0.55:
        return Regime("normal", 1.0, 2, f"stable vol={vol:.4f} breadth={breadth_ratio:.2f}")

    return Regime("risk_off", 0.6, 1, f"mid_regime vol={vol:.4f} breadth={breadth_ratio:.2f}")
