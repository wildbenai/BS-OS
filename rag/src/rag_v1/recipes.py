from __future__ import annotations

import argparse
import json
import re
from typing import List

import psycopg

from chunking import _split_text
from embedder import Embedder


def get_conn():
    import os
    dsn = os.getenv("RAG_DATABASE_URL")
    if not dsn:
        raise RuntimeError("RAG_DATABASE_URL is required")
    return psycopg.connect(dsn)


def auto_tags(text: str) -> List[str]:
    t = text.lower()
    tags = []
    if any(x in t for x in ["chicken", "beef", "lamb", "pork", "fish", "salmon"]):
        tags.append("protein-animal")
    if any(x in t for x in ["lentil", "bean", "chickpea", "tofu"]):
        tags.append("protein-plant")
    if any(x in t for x in ["salad", "lettuce"]):
        tags.append("salad")
    if "batch" in t or "freeze" in t:
        tags.append("batch-friendly")
    if any(x in t for x in ["issy", "sophie", "kid", "kids"]):
        tags.append("kid-friendly")
    if any(x in t for x in ["dijon", "shallot", "thyme", "olive oil", "vinegar"]):
        tags.append("dressing")
    return sorted(set(tags))


def add_recipe(title: str, raw_text: str, source_url: str | None, source_type: str = "manual") -> int:
    emb = Embedder()
    tags = auto_tags(raw_text)
    chunks = _split_text(raw_text, 1400)

    with get_conn() as conn, conn.cursor() as cur:
        cur.execute(
            """
            INSERT INTO recipes (title, source_url, source_type, raw_text, normalized_text, tags)
            VALUES (%s,%s,%s,%s,%s,%s::jsonb)
            RETURNING id
            """,
            (title, source_url, source_type, raw_text, raw_text, json.dumps(tags)),
        )
        recipe_id = cur.fetchone()[0]

        for i, c in enumerate(chunks):
            vec = emb.embed(c)
            cur.execute(
                """
                INSERT INTO recipe_chunks (recipe_id, chunk_index, content, embedding)
                VALUES (%s,%s,%s,%s)
                """,
                (recipe_id, i, c, vec),
            )
        conn.commit()
    return recipe_id


def search(query: str, limit: int = 8):
    emb = Embedder()
    qv = emb.embed(query)
    sql = """
    WITH semantic AS (
      SELECT rc.recipe_id,
             1 - (rc.embedding <=> %s::vector) AS sem_score
      FROM recipe_chunks rc
      ORDER BY rc.embedding <=> %s::vector
      LIMIT 80
    ),
    lexical AS (
      SELECT rc.recipe_id,
             max(ts_rank_cd(rc.content_tsv, plainto_tsquery('english', %s))) AS lex_score
      FROM recipe_chunks rc
      WHERE rc.content_tsv @@ plainto_tsquery('english', %s)
      GROUP BY rc.recipe_id
    )
    SELECT r.id, r.title, r.source_url, r.tags,
           max(0.7*s.sem_score + 0.3*coalesce(l.lex_score,0)) AS score
    FROM semantic s
    JOIN recipes r ON r.id=s.recipe_id
    LEFT JOIN lexical l ON l.recipe_id=s.recipe_id
    GROUP BY r.id, r.title, r.source_url, r.tags
    ORDER BY score DESC
    LIMIT %s
    """
    with get_conn() as conn, conn.cursor() as cur:
        cur.execute(sql, (qv, qv, query, query, limit))
        return cur.fetchall()


def main():
    p = argparse.ArgumentParser(description="Recipe RAG store/search")
    sub = p.add_subparsers(dest="cmd", required=True)

    a = sub.add_parser("add")
    a.add_argument("--title", required=True)
    a.add_argument("--text", required=True)
    a.add_argument("--source-url")
    a.add_argument("--source-type", default="manual")

    s = sub.add_parser("search")
    s.add_argument("query")
    s.add_argument("--limit", type=int, default=8)

    args = p.parse_args()

    if args.cmd == "add":
        rid = add_recipe(args.title, args.text, args.source_url, args.source_type)
        print(f"recipe_id={rid}")
    else:
        rows = search(args.query, args.limit)
        for r in rows:
            print(f"[{r[0]}] {r[1]} | score={r[4]:.4f} | tags={r[3]}")
            if r[2]:
                print(f"  src: {r[2]}")


if __name__ == "__main__":
    main()
