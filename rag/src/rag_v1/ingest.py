from __future__ import annotations

import argparse
from pathlib import Path

from chunking import gather_markdown_files, split_markdown
from embedder import Embedder
from store_pg import PgStore


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--init", action="store_true", help="Initialize DB schema")
    parser.add_argument("--paths", nargs="*", default=[], help="Files/directories to ingest")
    parser.add_argument("--max-chars", type=int, default=2200)
    parser.add_argument("--force", action="store_true", help="Reindex even if file checksum unchanged")
    args = parser.parse_args()

    store = PgStore.from_env()

    if args.init:
        sql_path = Path(__file__).resolve().parents[2] / "sql" / "001_init.sql"
        store.init_schema(sql_path)
        print("Schema initialized")
        return

    if not args.paths:
        raise SystemExit("Provide --paths")

    embedder = Embedder()
    embed_meta = {"provider": embedder.provider, "dims": embedder.dims}
    files = gather_markdown_files(args.paths)
    print(f"Found {len(files)} files")

    for f in files:
        text = f.read_text(errors="ignore")
        rel = str(f)
        doc_id, changed = store.upsert_document(
            rel,
            "markdown",
            text,
            {"source_path": rel, "embedding": embed_meta},
            force=args.force,
        )
        if not changed and store.chunk_count_for_source(rel) > 0:
            print(f"skip unchanged: {rel}")
            continue

        chunks = split_markdown(text, max_chars=args.max_chars)
        for c in chunks:
            emb = embedder.embed(c.content)
            meta = {"source_path": rel, "chunk_index": c.chunk_index, "heading": c.heading}
            store.insert_chunk(doc_id, rel, c.chunk_index, c.heading, c.content, emb, meta)

        print(f"indexed: {rel} ({len(chunks)} chunks)")


if __name__ == "__main__":
    main()
