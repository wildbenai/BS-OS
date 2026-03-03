# Browser Operator v2 Engine Decision Matrix

Date: 2026-03-03
Scope: dashboard validation + repeatable operator automation

| Engine | Reliability | Setup/ops cost | Best for | Weaknesses | Decision |
|---|---:|---:|---|---|---|
| Native browser (Playwright / OpenClaw browser tool) | 8/10 | 3/10 | Deterministic regression checks, CI-ready harness, local smoke runs | Can be brittle on unstable selectors unless refs disciplined | **Primary** |
| web-operator (task JSON + hybrid runner) | 6/10 | 5/10 | Higher-level task execution, quick operator-style runs, fallback orchestration | Less deterministic, task prompt drift can cause flaky steps | **Secondary** |
| ACP (agent control plane style adaptive planner) | 7/10 | 8/10 | Complex multi-app workflows with dynamic replanning | Heavy integration overhead for current phase; overkill for MVP | **Deferred** |

## Chosen strategy for Phase B
1. Use **native browser harness** as source of truth for dashboard validation.
2. Keep **web-operator** as execution wrapper/fallback for operator workflows.
3. Defer ACP until repeated cross-app orchestration pain appears.

## Exit criteria for next iteration
- Harness green 3 consecutive runs.
- Dashboard core flows validated with dummy data (board, decision, feedback).
- Flaky selectors reduced by using stable refs/roles.
