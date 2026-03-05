# Browser Fallback Runbook

## Primary Path
1. Use OpenClaw native `browser` tool for interactive/manual workflows.
2. Keep actions on a single tab/session when possible.
3. Verify result state before declaring success.

## Fallback Trigger
Switch to Playwright/web-operator when any of these occur:
- browser control service timeout/unavailable
- unstable refs or repeated action failures
- site requires deterministic scripted retry/checkpoint flow

## Fallback Path (web-operator)
1. Run task JSON with guardrails enabled.
2. Use checkpoints (`verify_cart`, explicit assertions) before success.
3. Capture screenshot + `last-run.json` logs.

## Rollback Rule
If fallback run fails twice with same failure signature:
- stop autonomous flow,
- escalate to interactive/manual checkpoint,
- preserve logs + screenshot,
- open bug ticket with repro steps.

## Safety defaults
- irreversible actions require checkpoint
- payment submit blocked unless explicitly approved
- always log action trail for audit
