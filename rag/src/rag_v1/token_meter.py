from __future__ import annotations

import json
from datetime import datetime, timezone
from pathlib import Path


def approx_tokens(text: str) -> int:
    return max(1, int(len(text) / 4))


def log_usage(workflow: str, prompt_chars: int, prompt_tokens: int, model: str = "unknown", out_path: str = "/home/ubuntu/.openclaw/workspace/rag/token-usage.jsonl"):
    p = Path(out_path)
    p.parent.mkdir(parents=True, exist_ok=True)
    rec = {
        "ts": datetime.now(timezone.utc).isoformat(),
        "workflow": workflow,
        "model": model,
        "prompt_chars": prompt_chars,
        "prompt_tokens_est": prompt_tokens,
    }
    with p.open("a", encoding="utf-8") as f:
        f.write(json.dumps(rec) + "\n")
