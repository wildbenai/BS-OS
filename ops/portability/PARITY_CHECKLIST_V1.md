# Parity Checklist v1 (Second-Instance Restore)

## Objective
Validate that Decision OS can be restored on a clean instance with equivalent functional behavior.

## Inputs
- Export artifact from `decision-os/exports/*.json`
- Workspace repo checkout
- Node/npm available

## Restore Procedure
1. Run `bash scripts/bootstrap_instance.sh`
2. In `decision-os/`, import snapshot:
   - `npm run import -- exports/<snapshot>.json --force`
3. Start Decision OS on isolated port:
   - `PORT=3200 npm start`

## Parity Assertions

### A. Data parity
- [ ] `cards` count equals source
- [ ] `blocks` count equals source
- [ ] `feedback` count equals source
- [ ] Representative sample IDs present

### B. API parity
- [ ] `GET /api/meta` returns expected lanes + cap=5
- [ ] `GET /api/cards` count matches snapshot
- [ ] `GET /api/blocks` count matches snapshot
- [ ] `GET /api/feedback?limit=20` returns expected latest items

### C. Rule parity
- [ ] Today lane cap enforced at 5 (API returns 409 on 6th new move/create)

### D. UI parity (smoke)
- [ ] Board renders cards
- [ ] Calendar renders planning blocks
- [ ] Review renders recent feedback

## Drift Classification
- Critical: data loss, cap rule broken, API contract mismatch
- Major: UI missing key panel/actions
- Minor: formatting or non-blocking UX variance

## Sign-off
- [ ] PASS (portable)
- [ ] PASS_WITH_NOTES
- [ ] FAIL (block rollout)
