from __future__ import annotations

import os
from dataclasses import dataclass
from dotenv import load_dotenv

load_dotenv()


def _bool(name: str, default: bool) -> bool:
    v = os.getenv(name)
    if v is None:
        return default
    return v.strip().lower() in {"1", "true", "yes", "on"}


@dataclass
class Settings:
    alpaca_key_id: str = os.getenv("ALPACA_KEY_ID", "")
    alpaca_secret_key: str = os.getenv("ALPACA_SECRET_KEY", "")
    alpaca_base_url: str = os.getenv("ALPACA_BASE_URL", "https://paper-api.alpaca.markets")
    polygon_api_key: str = os.getenv("POLYGON_API_KEY", "")

    paper_only: bool = _bool("PAPER_ONLY", True)
    allow_short: bool = _bool("ALLOW_SHORT", False)
    max_position_usd: float = float(os.getenv("MAX_POSITION_USD", "500"))
    max_daily_loss_usd: float = float(os.getenv("MAX_DAILY_LOSS_USD", "300"))
    max_open_positions: int = int(os.getenv("MAX_OPEN_POSITIONS", "3"))

    allowed_symbols: tuple[str, ...] = tuple(s.strip().upper() for s in os.getenv("ALLOWED_SYMBOLS", "SPY,QQQ").split(",") if s.strip())
    default_symbol: str = os.getenv("DEFAULT_SYMBOL", "SPY").upper()
    default_qty: int = int(os.getenv("DEFAULT_QTY", "1"))

    fast_window: int = int(os.getenv("FAST_WINDOW", "8"))
    slow_window: int = int(os.getenv("SLOW_WINDOW", "21"))
    model_name: str = os.getenv("MODEL_NAME", "meanrev_atr")
    bar_timespan: str = os.getenv("BAR_TIMESPAN", "day")
    bar_limit: int = int(os.getenv("BAR_LIMIT", "120"))

    max_spread_bps: float = float(os.getenv("MAX_SPREAD_BPS", "12"))
    min_last_bar_volume: int = int(os.getenv("MIN_LAST_BAR_VOLUME", "50000"))
    no_trade_open_minutes: int = int(os.getenv("NO_TRADE_OPEN_MINUTES", "5"))
    no_trade_close_minutes: int = int(os.getenv("NO_TRADE_CLOSE_MINUTES", "5"))
    enforce_rth_only: bool = _bool("ENFORCE_RTH_ONLY", True)

    regime_enabled: bool = _bool("REGIME_ENABLED", True)
    regime_symbol: str = os.getenv("REGIME_SYMBOL", "SPY").upper()


def load_settings() -> Settings:
    return Settings()
