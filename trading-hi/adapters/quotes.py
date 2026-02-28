from __future__ import annotations

import requests


class AlpacaQuotes:
    def __init__(self, key_id: str, secret_key: str):
        self.s = requests.Session()
        self.s.headers.update({
            "APCA-API-KEY-ID": key_id,
            "APCA-API-SECRET-KEY": secret_key,
        })

    def latest(self, symbol: str) -> dict:
        r = self.s.get("https://data.alpaca.markets/v2/stocks/quotes/latest", params={"symbols": symbol, "feed": "iex"}, timeout=20)
        r.raise_for_status()
        q = ((r.json().get("quotes") or {}).get(symbol) or {})
        return {
            "bid": q.get("bp"),
            "ask": q.get("ap"),
            "ts": q.get("t"),
        }
