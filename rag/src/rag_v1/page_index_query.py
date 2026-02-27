from __future__ import annotations

import os

import psycopg

from embedder import Embedder


def conn():
    dsn = os.getenv('RAG_DATABASE_URL')
    if not dsn:
        raise RuntimeError('RAG_DATABASE_URL required')
    return psycopg.connect(dsn)


def search(query: str, limit: int = 8):
    emb = Embedder()
    qv = emb.embed(query)
    sql = """
    WITH semantic AS (
      SELECT n.id, d.source_path, n.heading, n.content,
             1 - (n.embedding <=> %s::vector) AS sem_score,
             n.metadata
      FROM page_nodes n
      JOIN page_documents d ON d.id = n.document_id
      WHERE n.node_kind IN ('section','chunk')
      ORDER BY n.embedding <=> %s::vector
      LIMIT 120
    ),
    lexical AS (
      SELECT n.id, ts_rank_cd(n.content_tsv, plainto_tsquery('english', %s)) AS lex_score
      FROM page_nodes n
      WHERE n.content_tsv @@ plainto_tsquery('english', %s)
      LIMIT 120
    )
    SELECT s.source_path, s.heading, s.content,
           (0.72 * s.sem_score + 0.28 * COALESCE(l.lex_score,0)) AS score,
           s.metadata
    FROM semantic s
    LEFT JOIN lexical l ON l.id=s.id
    ORDER BY score DESC
    LIMIT %s
    """
    with conn() as c, c.cursor() as cur:
        cur.execute(sql, (qv, qv, query, query, limit))
        return cur.fetchall()


if __name__ == '__main__':
    import argparse

    p = argparse.ArgumentParser(description='Query page-index RAG')
    p.add_argument('query')
    p.add_argument('--limit', type=int, default=8)
    args = p.parse_args()

    rows = search(args.query, args.limit)
    for i, (source, heading, content, score, metadata) in enumerate(rows, 1):
        preview = (content[:220] + '...') if len(content) > 220 else content
        print(f"[{i}] score={score:.4f} | {source} | {heading or '-'}")
        print(preview)
        print()
