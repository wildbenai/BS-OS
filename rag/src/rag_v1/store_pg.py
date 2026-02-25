from __future__ import annotations

from dataclasses import dataclass
import hashlib
import json
import os
from pathlib import Path
from typing import Any

import psycopg


@dataclass
class PgStore:
    dsn: str

    @classmethod
    def from_env(cls) -> "PgStore":
        dsn = os.getenv("RAG_DATABASE_URL")
        if not dsn:
            raise RuntimeError("RAG_DATABASE_URL is required")
        return cls(dsn=dsn)

    def connect(self):
        return psycopg.connect(self.dsn)

    def init_schema(self, sql_path: Path):
        with self.connect() as conn, conn.cursor() as cur:
            cur.execute(sql_path.read_text())
            conn.commit()

    def upsert_document(self, source_path: str, source_type: str, text: str, metadata: dict[str, Any], force: bool = False) -> tuple[int, bool]:
        checksum = hashlib.sha256(text.encode("utf-8")).hexdigest()
        with self.connect() as conn, conn.cursor() as cur:
            cur.execute("SELECT id, checksum_sha256 FROM documents WHERE source_path = %s", (source_path,))
            row = cur.fetchone()
            if (not force) and row and row[1] == checksum:
                return row[0], False

            if row:
                doc_id = row[0]
                cur.execute(
                    "UPDATE documents SET checksum_sha256=%s, source_type=%s, metadata=%s::jsonb, updated_at=NOW() WHERE id=%s",
                    (checksum, source_type, json.dumps(metadata), doc_id),
                )
                cur.execute("DELETE FROM chunks WHERE document_id=%s", (doc_id,))
            else:
                cur.execute(
                    "INSERT INTO documents (source_path, source_type, checksum_sha256, metadata) VALUES (%s,%s,%s,%s::jsonb) RETURNING id",
                    (source_path, source_type, checksum, json.dumps(metadata)),
                )
                doc_id = cur.fetchone()[0]

            conn.commit()
            return doc_id, True

    def chunk_count_for_source(self, source_path: str) -> int:
        with self.connect() as conn, conn.cursor() as cur:
            cur.execute("SELECT COUNT(*) FROM chunks WHERE source_path=%s", (source_path,))
            return int(cur.fetchone()[0])

    def insert_chunk(self, document_id: int, source_path: str, chunk_index: int, heading: str | None, content: str, embedding: list[float], metadata: dict[str, Any]):
        with self.connect() as conn, conn.cursor() as cur:
            cur.execute(
                """
                INSERT INTO chunks (document_id, source_path, chunk_index, heading, content, embedding, metadata)
                VALUES (%s,%s,%s,%s,%s,%s,%s::jsonb)
                ON CONFLICT (source_path, chunk_index)
                DO UPDATE SET
                  document_id=EXCLUDED.document_id,
                  heading=EXCLUDED.heading,
                  content=EXCLUDED.content,
                  embedding=EXCLUDED.embedding,
                  metadata=EXCLUDED.metadata
                """,
                (document_id, source_path, chunk_index, heading, content, embedding, json.dumps(metadata)),
            )
            conn.commit()

    def query_hybrid(self, query_embedding: list[float], query_text: str, limit: int = 8):
        sql = """
        WITH semantic AS (
          SELECT id, source_path, heading, content, metadata,
                 1 - (embedding <=> %s::vector) AS sem_score
          FROM chunks
          ORDER BY embedding <=> %s::vector
          LIMIT 120
        ),
        lexical AS (
          SELECT id, ts_rank_cd(content_tsv, plainto_tsquery('english', %s)) AS lex_score
          FROM chunks
          WHERE content_tsv @@ plainto_tsquery('english', %s)
          LIMIT 120
        )
        SELECT s.source_path, s.heading, s.content, s.metadata,
               (
                 0.68 * s.sem_score +
                 0.32 * COALESCE(l.lex_score, 0) +
                 CASE WHEN s.source_path LIKE '%%/MEMORY.md' THEN 0.12 ELSE 0 END +
                 CASE WHEN %s ILIKE '%%anniversary%%' AND s.source_path LIKE '%%/MEMORY.md' THEN 0.20 ELSE 0 END +
                 CASE WHEN %s ILIKE '%%birthday%%' AND s.source_path LIKE '%%key_dates.md' THEN 0.10 ELSE 0 END
               ) AS score
        FROM semantic s
        LEFT JOIN lexical l ON l.id = s.id
        ORDER BY score DESC
        LIMIT %s
        """
        with self.connect() as conn, conn.cursor() as cur:
            cur.execute(sql, (query_embedding, query_embedding, query_text, query_text, query_text, query_text, limit))
            return cur.fetchall()
