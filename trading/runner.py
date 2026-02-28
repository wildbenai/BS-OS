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

    symbol = cfg.default_symbol
    bars = data.recent_bars(symbol, cfg.bar_timespan, cfg.bar_limit)
    valid = [b for b in bars if b.get("c") is not None and b.get("h") is not None and b.get("l") is not None]
    closes = [float(b["c"]) for b in valid]
    highs = [float(b["h"]) for b in valid]
    lows = [float(b["l"]) for b in valid]
    if not closes:
        log_event("skip", reason="no_bars", symbol=symbol)
        print("No bars")
        return

    signal = generate_signal(
        closes,
        highs=highs,
        lows=lows,
        fast_window=cfg.fast_window,
        slow_window=cfg.slow_window,
        model_name=cfg.model_name,
    )
    price = closes[-1]

    account = broker.get_account()
    positions = broker.list_positions()
    day_pl = current_day_pl(account)

    side = "buy" if signal == "buy" else "sell" if signal == "sell" else "hold"
    log_event("signal", symbol=symbol, signal=signal, price=price, day_pl=day_pl)

    if side == "hold":
        print(f"signal=hold symbol={symbol} price={price}")
        return

    decision = check_risk(
        symbol=symbol,
        side=side,
        qty=cfg.default_qty,
        price=price,
        allowed_symbols=cfg.allowed_symbols,
        allow_short=cfg.allow_short,
        max_position_usd=cfg.max_position_usd,
        max_open_positions=cfg.max_open_positions,
        open_positions=positions,
        day_pl_usd=day_pl,
        max_daily_loss_usd=cfg.max_daily_loss_usd,
    )

    if not decision.ok:
        log_event("blocked", symbol=symbol, side=side, reason=decision.reason)
        print(f"blocked={decision.reason}")
        return

    if cfg.paper_only is False:
        log_event("blocked", reason="paper_only_required")
        print("blocked=paper_only_required")
        return

    if dry_run:
        log_event("dry_run_order", symbol=symbol, side=side, qty=cfg.default_qty, price=price)
        print(f"dry_run order {side} {cfg.default_qty} {symbol} @~{price}")
        return

    order = broker.submit_market_order(symbol=symbol, qty=cfg.default_qty, side=side)
    log_event("order_submitted", symbol=symbol, side=side, qty=cfg.default_qty, order_id=order.get("id"))
    print(f"order_submitted id={order.get('id')} side={side} symbol={symbol}")


def main():
    ap = argparse.ArgumentParser(description="Paper trading runner")
    ap.add_argument("--once", action="store_true")
    ap.add_argument("--interval", type=int, default=60)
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
        time.sleep(max(10, args.interval))


if __name__ == "__main__":
    main()
