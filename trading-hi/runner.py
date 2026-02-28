from __future__ import annotations

import argparse
import time
from datetime import datetime, timezone
from pathlib import Path
from zoneinfo import ZoneInfo

from adapters.alpaca_broker import AlpacaBroker
from adapters.polygon_data import PolygonData
from adapters.quotes import AlpacaQuotes
from audit import log_event
from config import load_settings
from risk import check_risk
from strategy import generate_signal
from regime import classify_regime

ROOT = Path(__file__).resolve().parent
ET = ZoneInfo("America/New_York")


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
    out = []
    seen = set()
    for s in syms:
        s2 = s.strip().upper()
        if s2 and s2 not in seen:
            seen.add(s2)
            out.append(s2)
    return out or [cfg.default_symbol]


def _qty_for_price(cfg, price: float, size_mult: float = 1.0) -> int:
    if cfg.default_qty and cfg.default_qty > 0:
        return max(1, int(cfg.default_qty * max(size_mult, 0.1)))
    cap = cfg.max_position_usd * max(size_mult, 0.1)
    return max(1, int(cap / max(price, 0.01)))


def _is_rth_guarded(cfg) -> tuple[bool, str]:
    now_et = datetime.now(timezone.utc).astimezone(ET)
    if now_et.weekday() >= 5:
        return True, "weekend"

    minutes = now_et.hour * 60 + now_et.minute
    open_m = 9 * 60 + 30
    close_m = 16 * 60

    if cfg.enforce_rth_only and (minutes < open_m or minutes >= close_m):
        return True, "outside_rth"

    if open_m <= minutes < open_m + cfg.no_trade_open_minutes:
        return True, "open_noise_window"

    if close_m - cfg.no_trade_close_minutes <= minutes < close_m:
        return True, "close_noise_window"

    return False, ""


def run_once(dry_run: bool = False):
    cfg = load_settings()

    if kill_switch_on():
        log_event("blocked", reason="kill_switch")
        print("KILL_SWITCH active")
        return

    skip, reason = _is_rth_guarded(cfg)
    if skip:
        log_event("skip", reason=reason)
        print(f"cycle_skipped reason={reason}")
        return

    if not cfg.alpaca_key_id or not cfg.alpaca_secret_key:
        raise SystemExit("Missing Alpaca API credentials in .env")

    broker = AlpacaBroker(cfg.alpaca_key_id, cfg.alpaca_secret_key, cfg.alpaca_base_url)
    data = PolygonData(cfg.polygon_api_key, cfg.alpaca_key_id, cfg.alpaca_secret_key)
    quotes = AlpacaQuotes(cfg.alpaca_key_id, cfg.alpaca_secret_key)

    account = broker.get_account()
    positions = broker.list_positions()
    day_pl = current_day_pl(account)

    regime_mode = "normal"
    regime_size_mult = 1.0
    regime_max_positions = cfg.max_open_positions
    if cfg.regime_enabled:
        r_bars = data.recent_bars(cfg.regime_symbol, cfg.bar_timespan, max(60, cfg.bar_limit))
        r_valid = [b for b in r_bars if b.get("c") is not None]
        r_closes = [float(b["c"]) for b in r_valid]

        up = 0
        down = 0
        for s in _symbols(cfg):
            b = data.recent_bars(s, cfg.bar_timespan, 30)
            v = [x for x in b if x.get("c") is not None]
            if len(v) < 20:
                continue
            c0 = float(v[-20]["c"])
            c1 = float(v[-1]["c"])
            if c1 > c0:
                up += 1
            else:
                down += 1
        breadth = (up / max(1, (up + down)))

        reg = classify_regime(r_closes, breadth, day_pl, cfg.max_daily_loss_usd)
        regime_mode = reg.mode
        regime_size_mult = reg.size_mult
        regime_max_positions = max(0, min(cfg.max_open_positions, reg.max_positions))
        log_event("regime", mode=regime_mode, size_mult=regime_size_mult, max_positions=regime_max_positions, reason=reg.reason, breadth=breadth, day_pl=day_pl)

        if regime_mode == "stop":
            print(f"cycle_skipped reason=regime_stop ({reg.reason})")
            return

    submitted = 0
    considered = 0

    for symbol in _symbols(cfg):
        considered += 1

        quote = quotes.latest(symbol)
        bid = quote.get("bid")
        ask = quote.get("ask")
        if not bid or not ask or ask <= bid:
            log_event("skip", symbol=symbol, reason="invalid_quote")
            continue

        mid = (bid + ask) / 2.0
        spread_bps = ((ask - bid) / mid) * 10000.0
        if spread_bps > cfg.max_spread_bps:
            log_event("skip", symbol=symbol, reason="spread_too_wide", spread_bps=spread_bps)
            continue

        bars = data.recent_bars(symbol, cfg.bar_timespan, cfg.bar_limit)
        valid = [
            b
            for b in bars
            if b.get("c") is not None and b.get("h") is not None and b.get("l") is not None
        ]
        if not valid:
            log_event("skip", reason="no_bars", symbol=symbol)
            continue

        last_vol = int(valid[-1].get("v") or 0)
        if last_vol < cfg.min_last_bar_volume:
            log_event("skip", symbol=symbol, reason="low_volume", last_vol=last_vol)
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
        log_event(
            "signal",
            symbol=symbol,
            signal=signal,
            side=side,
            price=price,
            day_pl=day_pl,
            model=cfg.model_name,
            spread_bps=spread_bps,
            last_vol=last_vol,
        )

        if side == "hold":
            continue

        qty = _qty_for_price(cfg, price, regime_size_mult)

        decision = check_risk(
            symbol=symbol,
            side=side,
            qty=qty,
            price=price,
            allowed_symbols=tuple(_symbols(cfg)),
            allow_short=cfg.allow_short,
            max_position_usd=cfg.max_position_usd,
            max_open_positions=regime_max_positions,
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

    print(f"cycle_done model={cfg.model_name} regime={regime_mode} considered={considered} submitted={submitted}")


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
