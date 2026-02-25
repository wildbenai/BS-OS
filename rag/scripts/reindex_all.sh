#!/usr/bin/env bash
set -euo pipefail

ROOT="/home/ubuntu/.openclaw/workspace"
RAG_DIR="$ROOT/rag"

cd "$RAG_DIR"
. .venv/bin/activate

SECRET_JSON=$(aws secretsmanager get-secret-value --region ap-southeast-2 --secret-id skippy/rag/env --query SecretString --output text)
export RAG_DATABASE_URL=$(echo "$SECRET_JSON" | python -c "import sys,json; print(json.load(sys.stdin)['RAG_DATABASE_URL'])")

# choose provider before running, e.g.:
# export RAG_EMBED_PROVIDER=local-st
# export RAG_ST_MODEL=sentence-transformers/all-MiniLM-L6-v2

python src/rag_v1/ingest.py --force --paths "$ROOT/MEMORY.md" "$ROOT/memory" "$ROOT/knowledge"
