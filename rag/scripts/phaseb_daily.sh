#!/usr/bin/env bash
set -euo pipefail

ROOT="/home/ubuntu/.openclaw/workspace"
RAG="$ROOT/rag"

cd "$RAG"
source .venv/bin/activate

# Build compact snapshot from latest memory note (fallback to MEMORY.md)
LATEST_DAY=$(ls -1 "$ROOT/memory"/*.md 2>/dev/null | sort | tail -n 1 || true)
INPUT=${LATEST_DAY:-"$ROOT/MEMORY.md"}

python src/rag_v1/state_snapshot.py --input "$INPUT" --output "$RAG/state-snapshot.json" --max-lines 160 || true
python src/rag_v1/token_report.py --hours 72 --threshold 1200 --out "$RAG/token-report.md" || true

echo "phaseb_daily completed $(date -u +%Y-%m-%dT%H:%M:%SZ)" >> "$ROOT/memory/phaseb.log"
