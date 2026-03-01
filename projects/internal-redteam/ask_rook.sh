#!/usr/bin/env bash
set -euo pipefail

ROOT="/home/ubuntu/.openclaw/workspace/projects/internal-redteam"
CTX="${1:-}"

if [[ -z "$CTX" ]]; then
  echo "Usage: ask_rook.sh '<decision context>'"
  exit 1
fi

OUT="$ROOT/last_prompt.md"
cat > "$OUT" <<EOF
# Ask Rook Prompt

## Identity
$(cat "$ROOT/SOUL.md")

## Playbook
$(cat "$ROOT/PLAYBOOK.md")

## State
$(cat "$ROOT/STATE.md")

## Decision Context
$CTX

## Required output
1. Top 3 failure modes
2. Earliest warning indicators
3. Cheapest mitigation path
4. Go / Go-with-limits / No-go
EOF

echo "Prompt written: $OUT"
