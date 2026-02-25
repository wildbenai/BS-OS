from __future__ import annotations

import os
import psycopg

from embedder import Embedder


def main():
    dsn = os.getenv("RAG_DATABASE_URL")
    if not dsn:
        raise RuntimeError("RAG_DATABASE_URL required")

    emb = Embedder()

    with psycopg.connect(dsn) as conn, conn.cursor() as cur:
        cur.execute("SELECT id, content FROM recipe_chunks ORDER BY id")
        rows = cur.fetchall()
        for rid, content in rows:
            vec = emb.embed(content)
            cur.execute("UPDATE recipe_chunks SET embedding=%s, updated_at=NOW() WHERE id=%s", (vec, rid))
        conn.commit()

    print(f"re-embedded recipe chunks: {len(rows)} | provider={emb.provider}")


if __name__ == "__main__":
    main()
