from __future__ import annotations

from dataclasses import dataclass


@dataclass
class RiskDecision:
    ok: bool
    reason: str = "ok"


def check_risk(
    symbol: str,
    side: str,
    qty: int,
    price: float,
    allowed_symbols: tuple[str, ...],
    allow_short: bool,
    max_position_usd: float,
    max_open_positions: int,
    max_symbol_qty: int,
    open_positions: list[dict],
    day_pl_usd: float,
    max_daily_loss_usd: float,
) -> RiskDecision:
    if symbol not in allowed_symbols:
        return RiskDecision(False, "symbol_not_allowed")

    if side == "sell" and not allow_short:
        # only allow sell when existing long position present
        has_long = any(p.get("symbol") == symbol and float(p.get("qty", 0)) > 0 for p in open_positions)
        if not has_long:
            return RiskDecision(False, "shorting_disabled")

    notional = qty * price
    if notional > max_position_usd:
        return RiskDecision(False, "position_cap_exceeded")

    if len(open_positions) >= max_open_positions and side == "buy":
        has_symbol = any(p.get("symbol") == symbol for p in open_positions)
        if not has_symbol:
            return RiskDecision(False, "open_positions_cap_exceeded")

    if side == "buy":
        current_qty = 0.0
        for p in open_positions:
            if p.get("symbol") == symbol:
                try:
                    current_qty = float(p.get("qty", 0))
                except Exception:
                    current_qty = 0.0
                break
        if current_qty + qty > max_symbol_qty:
            return RiskDecision(False, "symbol_qty_cap_exceeded")

    if day_pl_usd <= -abs(max_daily_loss_usd):
        return RiskDecision(False, "daily_loss_cap_hit")

    return RiskDecision(True)
