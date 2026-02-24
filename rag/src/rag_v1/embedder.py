from __future__ import annotations

import os
from openai import OpenAI


class Embedder:
    def __init__(self, model: str = "text-embedding-3-large"):
        api_key = os.getenv("OPENAI_API_KEY")
        if not api_key:
            raise RuntimeError("OPENAI_API_KEY is required")
        self.client = OpenAI(api_key=api_key)
        self.model = model

    def embed(self, text: str) -> list[float]:
        res = self.client.embeddings.create(model=self.model, input=text)
        return res.data[0].embedding
