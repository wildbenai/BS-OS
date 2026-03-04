# Portability Readiness v1

## Goal
Ensure Ben/Skippy system can be transferred across hosts/agent instances with minimal behavior drift.

## Checklist

### A. Data portability
- [ ] Versioned schema docs for Decision OS + LifeOS
- [ ] Export tool (json/sql snapshot)
- [ ] Import tool with validation
- [ ] Restore test on clean instance

### B. Runtime portability
- [ ] Single env manifest (`.env.example` + ports + paths)
- [ ] Bootstrap script for fresh host setup
- [ ] Cron map as code (source controlled)
- [ ] Dependency lock/version pinning

### C. Agent portability
- [ ] Agent-agnostic API/event contracts
- [ ] Council role files + state persisted in project files
- [ ] Prompt-independent operating docs (runbooks/checklists)

### D. Verification
- [ ] Spin second instance, restore snapshot, run parity checks
- [ ] Compare key outputs (board counts, feedback stats, decision records)
- [ ] Sign-off report with drift notes

## Current status
- Rook: implemented
- Council others: initializing
- Decision OS: separate project scaffold + usable v0
