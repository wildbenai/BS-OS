# Knowledge Corpus Index (RAG Prep)

This folder contains imported long-form source material for future retrieval-augmented generation.

## Sources
- `pa-brain/` — imported from user-provided private repo zip (`wildbenai/pa-brain`).

## Suggested ingestion priority
1. `pa-brain/refs/*.md` (operating model, risk watchlist, dashboard structure)
2. `pa-brain/life_admin/*.md` (dates, contacts, schedule, gifts, travel)
3. `pa-brain/*.md` top-level briefs (calendar summary, meal plan, sailing brief)
4. `pa-brain/skills/**/*.md` (procedural references; lower priority for personal context retrieval)

## Chunking hints
- Chunk by heading sections (`#`, `##`, `###`), target 500-1200 tokens.
- Keep tables intact in single chunks where possible.
- Attach metadata per chunk:
  - `source_path`
  - `section_title`
  - `doc_type` (e.g., `contact`, `date`, `schedule`, `playbook`, `reference`)
  - `sensitivity` (`personal`, `ops`, `public-derived`)
  - `updated_at` (filesystem mtime)

## Query routing suggestion
- Fast memory answers: prefer `MEMORY.md` + latest `memory/YYYY-MM-DD.md`
- Detailed lookups: query `knowledge/pa-brain/life_admin/*`
- Strategy/process prompts: query `knowledge/pa-brain/refs/*`
