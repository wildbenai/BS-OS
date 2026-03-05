# BS.OS Epic Progress (production-minded increments)

## Epic 1 — Multi-user groups + permissions
Status: ✅ implemented
- Persistence model: users/groups/memberships.
- Owner-write / non-owner read-only gate enforced on write endpoints.
- Placeholder member creation endpoint + UI.
- No outbound invite/messaging flow implemented.

## Epic 2 — Calendar week+month UX
Status: ✅ implemented
- New week view with hour-slot overlays.
- Month view compact rendering + overflow indicators.
- Click-through to task/block detail.

## Epic 3 — Review-linked completion loop hardening
Status: ✅ implemented
- Done→Review intercept hardened across create/move/update states.
- Per-task review defaults via mode/template/prompt hierarchy.
- Review queue and completed history made richer.

## Epic 4 — Google read-first adapter scaffold
Status: ✅ scaffold complete (safe)
- Adapter config placeholders and integration metadata.
- Import path with source labels.
- Mock import fallback when credentials absent.
- Write-back remains disabled by default.

## Should/Killer
Status: ✅ partial-to-strong coverage
- Conflict detection suggestions.
- Night-before planning pass.
- Decision-linked calendar context.
- Council planning summary hooks.

## Notes
- App port remains 3100.
- sailing-dashboard untouched.
