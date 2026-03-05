# Browser Operator v2 Closeout Pack

## Engine policy
- Primary: OpenClaw native browser tool for interactive tasks.
- Fallback: web-operator Playwright harness when native browser is unavailable/unstable.
- Escalation: manual checkpoint for sensitive/irreversible steps.

## Trigger matrix
Use fallback when any apply:
1. browser control timeout/unreachable
2. repeated ref/action failures
3. deterministic replay needed with logs/screenshots

## Rollback rule
After 2 failures with same signature:
- stop autonomous run
- collect screenshot + logs
- switch to interactive/manual checkpoint

## Run checklist
1. Confirm target URL/session
2. Execute primary path
3. Verify expected UI state
4. On failure, execute fallback harness
5. Record outcome and next action

## Success metric
- reduced failed task loops
- explicit pass/fail evidence for each browser flow
