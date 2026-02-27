# RAG v1 (Skippy Memory Layer)

Model-agnostic retrieval layer for personal memory and operating context.

## Goals
- Persist memory outside chat sessions/models
- Support future agent iterations without migration pain
- Provide hybrid retrieval (semantic + keyword)
- Keep ingestion reproducible and auditable

## Stack (v1)
- PostgreSQL + pgvector
- Python ingestion/query CLI
- Markdown/file-first corpus (workspace files)

## Quick start
1. Start Postgres with pgvector (existing DB is fine)
2. Set env:
   - `RAG_DATABASE_URL=postgresql://...`
   - `RAG_EMBED_PROVIDER=local` (hash), `local-st` (sentence-transformers), or `openai`
   - `RAG_EMBED_DIMS=1536` (default)
   - `RAG_ST_MODEL=sentence-transformers/all-MiniLM-L6-v2` (for `local-st`)
   - `OPENAI_API_KEY=...` (only if provider is `openai`)
3. Install deps:
   - `pip install -r rag/requirements.txt`
4. Initialize schema:
   - `python rag/src/rag_v1/ingest.py --init`
5. Ingest corpus:
   - `python rag/src/rag_v1/ingest.py --paths MEMORY.md memory knowledge`
6. Query:
   - `python rag/src/rag_v1/query.py "When is Jordi's birthday?"`

7. Recipe store (new):
   - init schema: `python -c '...execute rag/sql/002_recipes.sql...'` (already applied)
   - add recipe (direct): `python rag/src/rag_v1/recipes.py add --title "..." --text "..." --source-url "..."`
   - add recipe (intake template):
     - `python rag/src/rag_v1/recipe_intake.py --init-template`
     - fill `rag/recipe-intake-template.txt`
     - `python rag/src/rag_v1/recipe_intake.py --input-file rag/recipe-intake-template.txt`
   - search recipe: `python rag/src/rag_v1/recipes.py search "high protein batch dinner"`

## Data model
- `documents`: source-level metadata and checksums
- `chunks`: chunked text, embeddings, tsvector, and metadata

## Design notes
- Idempotent upsert by `(source_path, chunk_index)`
- SHA256 checksums to skip unchanged docs
- Heading-aware chunking for markdown
- Hybrid ranking:
  - cosine similarity (embedding)
  - BM25-ish full-text rank (`ts_rank_cd`)

## Routing + Cost Control
- See `rag/router.yaml` for model routing policy and budget guardrails.
- See `rag/ROUTING.md` for implementation notes.

## Evaluation
- Benchmark file: `rag/eval/benchmark.yaml`
- Run:
  - `python rag/src/rag_v1/eval.py --k 5`
- Reindex helper:
  - `bash rag/scripts/reindex_all.sh`

## Phase B Runtime Efficiency
- State compaction snapshot:
  - `python rag/src/rag_v1/state_snapshot.py --input memory/YYYY-MM-DD.md`
- Token telemetry report:
  - `python rag/src/rag_v1/token_report.py --hours 72 --threshold 1200`
- Daily automation:
  - `rag/scripts/phaseb_daily.sh` (cron scheduled)

## Page-Index RAG Layer (new)
Hierarchical retrieval index for document/page/section/chunk semantics.

- Schema: `rag/sql/004_page_index.sql`
- Build index:
  - `python rag/src/rag_v1/page_index_migrate.py --paths MEMORY.md memory knowledge`
- Query index:
  - `python rag/src/rag_v1/page_index_query.py "When is Jordi's birthday?"`

This complements (not replaces) LifeOS structured truth tables.

## LifeOS Structured Truth Layer (new)
This sits alongside RAG and stores authoritative facts/preferences.

- Schema: `rag/sql/003_lifeos.sql`
- Migration from imported markdown:
  - `python rag/src/rag_v1/lifeos_migrate.py`
- Query examples:
  - `python rag/src/rag_v1/lifeos_query.py dates --q "Jordi"`
  - `python rag/src/rag_v1/lifeos_query.py prefs --q "Jordi"`
  - `python rag/src/rag_v1/lifeos_query.py signals --q "work"`

### Retrieval policy
1. Critical facts (dates, contacts, preferences, routines): query LifeOS structured tables first.
2. Context/detail/long-form: query Page-Index RAG second.
3. If conflict: newest high-confidence structured record wins.

### Resolver (LifeOS-first + Page-Index fallback)
- Script: `rag/src/rag_v1/resolver.py`
- Example:
  - `python rag/src/rag_v1/resolver.py "When is Jordi's birthday?"`
  - `python rag/src/rag_v1/resolver.py "What did Denis change in the variation contract?"`
- Default workflow wiring:
  - `query.py` uses resolver by default
  - `eval.py` uses resolver by default (recipes stay recipe-domain specific)

### Chat signal ingestion (explicit, curated)
- Script: `rag/src/rag_v1/chat_signals_ingest.py`
- Example:
  - `python rag/src/rag_v1/chat_signals_ingest.py --text "I prefer short bullet summaries" --source "telegram-chat"`
- This intentionally ingests only explicit signals (preference/decision/routine patterns), not full chat firehose.

## Next steps (v2)
- Notion sync adapter
- Email/thread adapters
- Re-ranker model
- Retrieval eval harness + quality dashboard
- Runtime hook to enforce `router.yaml` automatically
