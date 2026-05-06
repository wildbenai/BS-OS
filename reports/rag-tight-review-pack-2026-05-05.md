# RAG Tight Review Pack (2026-05-05)

## 1) What this is
The RAG system is a **workspace-local memory/retrieval layer** in `rag/` with:
- document + chunk ingestion
- hybrid retrieval (vector + keyword)
- LifeOS structured truth tables
- page-index retrieval layer
- resolver that prioritizes structured facts first

Primary docs:
- `rag/README.md`
- `rag/ROUTING.md`
- `rag/router.yaml`

## 2) Current architecture (implemented)

### Data/storage
- PostgreSQL + pgvector
- SQL schemas present:
  - `rag/sql/001_init.sql` (documents/chunks baseline)
  - `rag/sql/002_recipes.sql` (recipe domain)
  - `rag/sql/003_lifeos.sql` (structured truth layer)
  - `rag/sql/004_page_index.sql` (hierarchical page/section/chunk index)

### Runtime modules (present)
- Ingestion/query core:
  - `rag/src/rag_v1/ingest.py`
  - `rag/src/rag_v1/query.py`
  - `rag/src/rag_v1/store_pg.py`
  - `rag/src/rag_v1/embedder.py`
- Structured truth:
  - `rag/src/rag_v1/lifeos_migrate.py`
  - `rag/src/rag_v1/lifeos_query.py`
- Page index:
  - `rag/src/rag_v1/page_index_migrate.py`
  - `rag/src/rag_v1/page_index_query.py`
- Resolver:
  - `rag/src/rag_v1/resolver.py` (LifeOS-first + page-index fallback)
- Utilities/eval:
  - `rag/src/rag_v1/eval.py`
  - `rag/src/rag_v1/token_report.py`
  - `rag/src/rag_v1/state_snapshot.py`

### Routing/cost policy
- Policy docs exist (`router.yaml` + `ROUTING.md`), including tiering + soft/hard budget behavior.

## 3) What appears complete vs incomplete

### Complete-enough for practical use now
- Core ingestion/query pipeline exists.
- Structured truth + page-index layering exists.
- Resolver path exists.
- Recipe intake/search flow exists.

### Likely incomplete / not fully productionized yet
- Explicit runtime enforcement hook for `router.yaml` appears documented but not verified as wired into all assistant flows.
- Evaluation appears available, but no visible quality dashboard artifact in this pass.
- Ops hardening (automated health checks, migration/version tracking, backup/restore runbook) not obvious from top-level docs.

## 4) Risks / gaps to address first
1. **Policy-vs-runtime drift:** routing policy documented but may not be universally enforced.
2. **Observability gap:** no clear single pane for retrieval quality + cost trends.
3. **Operational safety:** secrets and local state may be mixed in working dirs (needs strict `.gitignore` and secret hygiene checks).

## 5) Recommended top 3 next actions
1. **Wire & verify router enforcement**
   - Ensure every query path records chosen tier/provider + confidence + budget state.
2. **Add retrieval scorecard job**
   - Nightly eval over benchmark set; output pass/fail + regressions.
3. **Harden repo hygiene**
   - Confirm secrets/venv/state files excluded from VCS; add pre-commit secret scan.

## 6) Exact review checklist for Ben
- Read `rag/README.md` for capabilities/scope.
- Inspect `rag/sql/003_lifeos.sql` and `rag/sql/004_page_index.sql` for data-model maturity.
- Verify resolver behavior in `rag/src/rag_v1/resolver.py`.
- Validate ingestion/query scripts run end-to-end in your env.
- Confirm routing policy is actually applied (not just documented).

## 7) Repo status note
RAG folder is currently in the main workspace repo (`BS-OS`), not a separate git remote in this environment.
