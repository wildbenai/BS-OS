from __future__ import annotations

import json
import os
from pathlib import Path

import psycopg

from chunking import gather_markdown_files, split_markdown
from embedder import Embedder


def get_conn():
    dsn = os.getenv("RAG_DATABASE_URL")
    if not dsn:
        raise RuntimeError("RAG_DATABASE_URL required")
    return psycopg.connect(dsn)


def init_schema(cur):
    sql = Path('/home/ubuntu/.openclaw/workspace/rag/sql/004_page_index.sql').read_text()
    cur.execute(sql)


def upsert_document(cur, source_path: str, title: str, doc_type: str = 'markdown') -> int:
    cur.execute(
        """
        INSERT INTO page_documents(source_path, doc_type, title, metadata)
        VALUES (%s,%s,%s,%s::jsonb)
        ON CONFLICT (source_path) DO UPDATE
          SET doc_type=EXCLUDED.doc_type, title=EXCLUDED.title, updated_at=NOW()
        RETURNING id
        """,
        (source_path, doc_type, title, json.dumps({"source_path": source_path})),
    )
    return cur.fetchone()[0]


def add_node(cur, document_id: int, parent_id: int | None, kind: str, idx: int, heading: str | None, content: str, embedding, metadata: dict) -> int:
    cur.execute(
        """
        INSERT INTO page_nodes(document_id, parent_id, node_kind, node_index, heading, content, embedding, metadata)
        VALUES (%s,%s,%s,%s,%s,%s,%s,%s::jsonb)
        ON CONFLICT (document_id, node_kind, node_index, COALESCE(heading, ''))
        DO UPDATE SET parent_id=EXCLUDED.parent_id, content=EXCLUDED.content, embedding=EXCLUDED.embedding, metadata=EXCLUDED.metadata, updated_at=NOW()
        RETURNING id
        """,
        (document_id, parent_id, kind, idx, heading, content, embedding, json.dumps(metadata)),
    )
    return cur.fetchone()[0]


def migrate_paths(paths: list[str]):
    emb = Embedder()
    files = gather_markdown_files(paths)

    with get_conn() as conn, conn.cursor() as cur:
        init_schema(cur)
        for f in files:
            text = f.read_text(errors='ignore')
            source = str(f)
            doc_id = upsert_document(cur, source, f.name)

            # remove old nodes for clean rebuild
            cur.execute("DELETE FROM page_nodes WHERE document_id=%s", (doc_id,))

            page_id = add_node(cur, doc_id, None, 'page', 0, f.name, '', emb.embed(f.name), {"level": 0})
            sections = split_markdown(text, max_chars=2200)
            for i, c in enumerate(sections):
                section_id = add_node(
                    cur,
                    doc_id,
                    page_id,
                    'section',
                    i,
                    c.heading,
                    c.content,
                    emb.embed((c.heading or '') + "\n" + c.content[:1200]),
                    {"level": 1, "source_path": source, "heading": c.heading},
                )
                # add chunk node mirroring section for now (future: deeper subsection split)
                add_node(
                    cur,
                    doc_id,
                    section_id,
                    'chunk',
                    i,
                    c.heading,
                    c.content,
                    emb.embed(c.content),
                    {"level": 2, "source_path": source, "heading": c.heading},
                )

        conn.commit()

    print(f"page-index migration complete: {len(files)} files")


if __name__ == '__main__':
    import argparse

    p = argparse.ArgumentParser(description='Build page-index RAG tables from markdown files')
    p.add_argument('--paths', nargs='*', default=['/home/ubuntu/.openclaw/workspace/MEMORY.md', '/home/ubuntu/.openclaw/workspace/memory', '/home/ubuntu/.openclaw/workspace/knowledge'])
    args = p.parse_args()
    migrate_paths(args.paths)
