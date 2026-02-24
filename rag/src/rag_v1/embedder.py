from __future__ import annotations

import hashlib
import math
import os
import re
from typing import List

from openai import OpenAI


TOKEN_RE = re.compile(r"[A-Za-z0-9_]+")


class Embedder:
    def __init__(self, model: str = "text-embedding-3-small", dims: int = 1536):
        self.provider = os.getenv("RAG_EMBED_PROVIDER", "local").strip().lower()
        self.model = model
        self.dims = dims

        self.client = None
        if self.provider == "openai":
            api_key = os.getenv("OPENAI_API_KEY")
            if not api_key:
                raise RuntimeError("OPENAI_API_KEY is required for RAG_EMBED_PROVIDER=openai")
            self.client = OpenAI(api_key=api_key)

    def embed(self, text: str) -> List[float]:
        if self.provider == "openai":
            res = self.client.embeddings.create(model=self.model, input=text)
            return res.data[0].embedding
        return self._local_hash_embedding(text)

    def _local_hash_embedding(self, text: str) -> List[float]:
        vec = [0.0] * self.dims
        tokens = TOKEN_RE.findall(text.lower())
        if not tokens:
            return vec

        for tok in tokens:
            h = hashlib.blake2b(tok.encode("utf-8"), digest_size=16).digest()
            idx = int.from_bytes(h[:8], "big") % self.dims
            sign = 1.0 if (h[8] & 1) == 0 else -1.0
            vec[idx] += sign

        norm = math.sqrt(sum(v * v for v in vec))
        if norm > 0:
            vec = [v / norm for v in vec]
        return vec
