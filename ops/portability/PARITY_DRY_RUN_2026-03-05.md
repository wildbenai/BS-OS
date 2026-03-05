# Parity Dry-Run — 2026-03-05

## Scope
Decision OS restore/portability smoke check against current runtime and portability artifacts.

## Checklist (Pass/Fail)
- [x] Export artifact exists (`decision-os/exports/*.json`)
- [x] Import script available (`decision-os/scripts/import_store.js`)
- [x] API meta parity (`/api/meta` lanes + todayCap=5)
- [x] Data parity loaded (cards/blocks/feedback readable)
- [x] Today-cap rule parity enforced at API layer (409 when exceeding cap)
- [x] Bootstrap skeleton present (`scripts/bootstrap_instance.sh`)
- [x] Env manifest present (`ops/ENV_MANIFEST.md`)

## Result
**PASS_WITH_NOTES**

### Notes
- Runtime parity is healthy for v0.
- Next hardening: run the same checklist on a truly clean second host path (not same host/FS) and add checksum verification on exports.
