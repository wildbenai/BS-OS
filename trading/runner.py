from __future__ import annotations

import argparse
import time
from pathlib import Path

from adapters.alpaca_broker import AlpacaBroker
from adapters.polygon_data import PolygonData
from audit import log_event
from config import load_settings
from risk import check_risk
from strategy import generate_signal

ROOT = Path(__file__).resolve().parent


def kill_switch_on() -> bool:
    return (ROOT / "KILL_SWITCH").exists()


def current_day_pl(account: dict) -> float:
    try:
        return float(account.get("equity", 0)) - float(account.get("last_equity", 0))
    except Exception:
        return 0.0


def _derive_side(signal: str, symbol: str, positions: list[dict]) -> str:
    if signal == "buy":
        return "buy"
    if signal == "sell":
        has_long = any(p.get("symbol") == symbol and float(p.get("qty", 0)) > 0 for p in positions)
        return "sell" if has_long else "hold"
    return "hold"


def _symbols(cfg) -> list[str]:
    syms = list(cfg.allowed_symbols) if cfg.allowed_symbols else [cfg.default_symbol]
    # Keep deterministic order + de-dup
    out = []
    seen = set()
    for s in syms:
        s2 = s.strip().upper()
        if s2 and s2 not in seen:
            seen.add(s2)
            out.append(s2)
    return out or [cfg.default_symbol]


def _qty_for_price(cfg, price: float) -> int:
    if cfg.default_qty and cfg.default_qty > 0:
        return cfg.default_qty
    # auto-size by notional cap
    return max(1, int(cfg.max_position_usd / max(price, 0.01)))


def run_once(dry_run: bool = False):
    cfg = load_settings()

    if kill_switch_on():
        log_event("blocked", reason="kill_switch")
        print("KILL_SWITCH active")
        return

    if not cfg.alpaca_key_id or not cfg.alpaca_secret_key:
        raise SystemExit("Missing Alpaca API credentials in .env")

    broker = AlpacaBroker(cfg.alpaca_key_id, cfg.alpaca_secret_key, cfg.alpaca_base_url)
    data = PolygonData(cfg.polygon_api_key, cfg.alpaca_key_id, cfg.alpaca_secret_key)

    account = broker.get_account()
    positions = broker.list_positions()
    day_pl = current_day_pl(account)

    submitted = 0
    considered = 0

    for symbol in _symbols(cfg):
        considered += 1
        bars = data.recent_bars(symbol, cfg.bar_timespan, cfg.bar_limit)
        valid = [b for b in bars if b.get("c") is not None and b.get("h") is not None and b.get("l") is not None]
        if not valid:
            log_event("skip", reason="no_bars", symbol=symbol)
            continue

        closes = [float(b["c"]) for b in valid]
        highs = [float(b["h"]) for b in valid]
        lows = [float(b["l"]) for b in valid]

        signal = generate_signal(
            closes,
            highs=highs,
            lows=lows,
            fast_window=cfg.fast_window,
            slow_window=cfg.slow_window,
            model_name=cfg.model_name,
        )
        price = closes[-1]

        side = _derive_side(signal, symbol, positions)

        if side == "hold" and cfg.pressure_test_mode and symbol == cfg.pressure_test_symbol:
            has_symbol_pos = any(p.get("symbol") == symbol and float(p.get("qty", 0)) != 0 for p in positions)
            if not has_symbol_pos:
                side = "buy"
                log_event("pressure_test_force", symbol=symbol, reason="hold_override_for_path_validation")

        log_event("signal", symbol=symbol, signal=signal, side=side, price=price, day_pl=day_pl, model=cfg.model_name)

        if side == "hold":
            continue

        qty = cfg.pressure_test_qty if (cfg.pressure_test_mode and symbol == cfg.pressure_test_symbol) else _qty_for_price(cfg, price)

        decision = check_risk(
            symbol=symbol,
            side=side,
            qty=qty,
            price=price,
            allowed_symbols=tuple(_symbols(cfg)),
            allow_short=cfg.allow_short,
            max_position_usd=cfg.max_position_usd,
            max_open_positions=cfg.max_open_positions,
            max_symbol_qty=cfg.max_symbol_qty,
            open_positions=positions,
            day_pl_usd=day_pl,
            max_daily_loss_usd=cfg.max_daily_loss_usd,
        )

        if not decision.ok:
            log_event("blocked", symbol=symbol, side=side, reason=decision.reason)
            continue

        if cfg.paper_only is False:
            log_event("blocked", reason="paper_only_required", symbol=symbol)
            continue

        if dry_run:
            log_event("dry_run_order", symbol=symbol, side=side, qty=qty, price=price)
            print(f"dry_run order {side} {qty} {symbol} @~{price}")
        else:
            order = broker.submit_market_order(symbol=symbol, qty=qty, side=side)
            log_event("order_submitted", symbol=symbol, side=side, qty=qty, order_id=order.get("id"))
            print(f"order_submitted id={order.get('id')} side={side} symbol={symbol} qty={qty}")

        submitted += 1

    print(f"cycle_done model={cfg.model_name} considered={considered} submitted={submitted}")


def main():
    ap = argparse.ArgumentParser(description="Paper trading runner")
    ap.add_argument("--once", action="store_true")
    ap.add_argument("--interval", type=int, default=900)
    ap.add_argument("--dry-run", action="store_true")
    args = ap.parse_args()

    if args.once:
        run_once(dry_run=args.dry_run)
        return

    while True:
        try:
            run_once(dry_run=args.dry_run)
        except Exception as e:
            log_event("error", error=str(e))
            print(f"error={e}")
        time.sleep(max(60, args.interval))


if __name__ == "__main__":
    main()
