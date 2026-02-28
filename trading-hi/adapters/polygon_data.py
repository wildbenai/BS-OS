from __future__ import annotations

from datetime import datetime, timedelta, timezone
import requests


class PolygonData:
    def __init__(self, api_key: str, alpaca_key_id: str = "", alpaca_secret_key: str = ""):
        self.api_key = api_key
        self.alpaca_key_id = alpaca_key_id
        self.alpaca_secret_key = alpaca_secret_key
        self.s = requests.Session()

    def _polygon_bars(self, symbol: str, timespan: str, limit: int) -> list[dict]:
        end = datetime.now(timezone.utc)
        start = end - timedelta(days=5)
        url = (
            f"https://api.polygon.io/v2/aggs/ticker/{symbol}/range/1/{timespan}/"
            f"{start.date()}/{end.date()}"
        )
        params = {"adjusted": "true", "sort": "asc", "limit": max(20, min(limit, 5000)), "apiKey": self.api_key}
        r = self.s.get(url, params=params, timeout=25)
        r.raise_for_status()
        data = r.json()
        return data.get("results", [])[-limit:]

    def _alpaca_bars(self, symbol: str, timespan: str, limit: int) -> list[dict]:
        tf = "1Min" if timespan == "minute" else "1Day"
        url = "https://data.alpaca.markets/v2/stocks/bars"
        end = datetime.now(timezone.utc)
        lookback_days = 7 if timespan == "minute" else 120
        start = end - timedelta(days=lookback_days)
        params = {
            "symbols": symbol,
            "timeframe": tf,
            "start": start.isoformat().replace('+00:00', 'Z'),
            "end": end.isoformat().replace('+00:00', 'Z'),
            "limit": max(20, min(limit, 1000)),
            "feed": "iex",
        }
        headers = {
            "APCA-API-KEY-ID": self.alpaca_key_id,
            "APCA-API-SECRET-KEY": self.alpaca_secret_key,
        }
        r = self.s.get(url, params=params, headers=headers, timeout=25)
        r.raise_for_status()
        data = r.json()
        bars = (data.get("bars") or {}).get(symbol, [])
        # normalize to polygon-like shape expected by runner
        return [
            {
                "c": b.get("c"),
                "h": b.get("h"),
                "l": b.get("l"),
                "o": b.get("o"),
                "v": b.get("v"),
                "t": b.get("t"),
            }
            for b in bars
            if b.get("c") is not None and b.get("h") is not None and b.get("l") is not None
        ]

    def recent_bars(self, symbol: str, timespan: str = "minute", limit: int = 80) -> list[dict]:
        if self.api_key:
            return self._polygon_bars(symbol, timespan, limit)
        if self.alpaca_key_id and self.alpaca_secret_key:
            return self._alpaca_bars(symbol, timespan, limit)
        raise RuntimeError("No market data credentials configured (POLYGON_API_KEY or Alpaca market data keys)")
