# AI Continuity Notes

Goal: allow another AI model/agent to continue work with minimal context loss.

## Required reading order
1. `README.md`
2. `HANDOFF.md`
3. `docs/SUTTONOS_TECH_SPEC_V1.md`
4. `docs/BSOS_V1_FEATURE_MATRIX.md`
5. `docs/BSOS_EPIC_PROGRESS.md`
6. `docs/AWS_CUSTOM_DOMAIN_RUNBOOK.md`

## Working agreements
- Keep changes small, coherent, commit by feature slice.
- Preserve strict role defaults and family-safe behavior.
- Do not introduce outbound invite/send behavior without explicit approval.
- Maintain portability docs as first-class artifacts.

## Definition of done for any feature
- API + UI path works
- smoke test updated/passes
- docs updated
- rollback impact noted
