from __future__ import annotations

import argparse

from embedder import Embedder
from store_pg import PgStore


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("query")
    parser.add_argument("--limit", type=int, default=8)
    args = parser.parse_args()

    store = PgStore.from_env()
    embedder = Embedder()

    q_emb = embedder.embed(args.query)
    rows = store.query_hybrid(q_emb, args.query, limit=args.limit)

    for i, (source_path, heading, content, metadata, score) in enumerate(rows, start=1):
        preview = (content[:240] + "...") if len(content) > 240 else content
        print(f"[{i}] score={score:.4f} | {source_path} | {heading or '-'}")
        print(preview)
        print()


if __name__ == "__main__":
    main()
