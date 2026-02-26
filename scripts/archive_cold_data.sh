#!/usr/bin/env bash
set -euo pipefail

BUCKET="${ARCHIVE_BUCKET:-skippy-archive-833082650137-ap-southeast-2}"
TS=$(date -u +%Y%m%dT%H%M%SZ)
ROOT="/home/ubuntu/.openclaw/workspace"

mkdir -p "$ROOT/web-operator/logs"

# Archive known cold dirs if they exist and non-empty
for d in \
  "$ROOT/integrations/gmail/tmp_attach" \
  "$ROOT/integrations/gmail/tmp_attach_all" \
  "$ROOT/web-operator/logs"; do
  if [ -d "$d" ] && [ "$(find "$d" -type f | wc -l)" -gt 0 ]; then
    rel=${d#"$ROOT/"}
    aws s3 sync "$d" "s3://$BUCKET/archives/$TS/$rel" --only-show-errors
  fi
done

# prune old local screenshots/logs older than 14 days
find "$ROOT/web-operator/logs" -type f -mtime +14 -delete || true

echo "archive complete: $TS -> s3://$BUCKET/archives/$TS/"
