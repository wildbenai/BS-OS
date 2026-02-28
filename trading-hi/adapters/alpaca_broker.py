from __future__ import annotations

import requests


class AlpacaBroker:
    def __init__(self, key_id: str, secret_key: str, base_url: str):
        self.base_url = base_url.rstrip("/")
        self.s = requests.Session()
        self.s.headers.update({
            "APCA-API-KEY-ID": key_id,
            "APCA-API-SECRET-KEY": secret_key,
            "Content-Type": "application/json",
        })

    def get_account(self) -> dict:
        r = self.s.get(f"{self.base_url}/v2/account", timeout=20)
        r.raise_for_status()
        return r.json()

    def list_positions(self) -> list[dict]:
        r = self.s.get(f"{self.base_url}/v2/positions", timeout=20)
        r.raise_for_status()
        return r.json()

    def submit_market_order(self, symbol: str, qty: int, side: str, tif: str = "day") -> dict:
        payload = {
            "symbol": symbol,
            "qty": str(qty),
            "side": side,
            "type": "market",
            "time_in_force": tif,
        }
        r = self.s.post(f"{self.base_url}/v2/orders", json=payload, timeout=20)
        r.raise_for_status()
        return r.json()
