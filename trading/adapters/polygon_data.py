from __future__ import annotations

from datetime import datetime, timedelta, timezone
import requests


class PolygonData:
    def __init__(self, api_key: str):
        self.api_key = api_key
        self.s = requests.Session()

    def recent_bars(self, symbol: str, timespan: str = "minute", limit: int = 80) -> list[dict]:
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
        results = data.get("results", [])
        return results[-limit:]
