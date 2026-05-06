# Decision OS + Task/Time OS Build Plan (v1)

Date: 2026-03-03
Owner: Skippy
Status: Approved to execute

## Confirmed inputs from Ben
- Board lanes: yes to proposed baseline + Delegated lane
- Today card cap: 5
- Time planning cadence: night-before (flexible)
- No hard no-interrupt windows for now
- Calendar: use internal dashboard calendar first (not Google UI), but provision push/pull to Google Calendar later
- Feedback modes: all three (emoji/buttons, yes-no, 1-5) depending on context
- Feedback timing: daily + immediate on detected task completion when possible
- Integrations priority: Calendar, Email, Trello/Notion-style board, Telegram workflows, Slack, Motion; exclude WhatsApp for now
- Write mode default: auto-draft (provision for future auto-apply)

---

## Product goal
Build a persistent personal operating system that models Ben’s decisions, preferences, execution behavior, and outcomes — with low-friction feedback loops and practical task/time management.

## System architecture (3 layers)

### 1) Decision OS (mind model)
Core entities:
- Decision
- Option
- Prediction
- Outcome
- Calibration
- Preference (confidence-scored)

Key capabilities:
- Capture rationale + confidence at decision time
- Link outcomes back to decision IDs
- Score calibration drift over time
- Detect preference contradictions and prompt reconciliation

### 2) Execution OS (Trello-style task/time)
Board model:
- Lanes: Inbox, This Week, Today, Doing, Waiting, Delegated, Done
- WIP cap for Today: 5
- Card types: task, decision, follow-up, routine
- Card metadata: effort, energy, priority, domain, due, owner, blockers

Time layer:
- Night-before planning pass (primary)
- Flexible morning adjustment pass
- Internal calendar view in dashboard
- Future connector contracts for Google Calendar push/pull

### 3) Feedback OS (learning loop)
Feedback channels:
- quick emoji/buttons
- yes/no binary
- 1-5 score
- optional text note

Trigger model:
- daily check-in prompt
- immediate feedback request on likely task-completion events

Learning updates:
- update preference confidence
- update assistant execution policy
- update decision calibration metrics

---

## Integration plan

### Wave 1 (now)
- Internal board + internal calendar + feedback capture + Decision OS core
- Slack + Telegram event ingestion (read + draft support)
- Email draft workflow integration

### Wave 2
- Motion connector (task/time sync adapter)
- Google Calendar push/pull adapters (disabled by default, provisioned)
- Notion/Trello export/import compatibility adapter

### Wave 3
- Controlled auto-apply mode (guarded by policy + per-action confirmation rules)

---

## Data model implementation plan

## DB schema additions
1. decision_records
2. decision_options
3. decision_predictions
4. decision_outcomes
5. preference_signals (with confidence + decay)
6. feedback_events
7. board_cards
8. board_card_events
9. planning_blocks
10. integration_adapters (capability + state)

## Indexing / retrieval
- Decision-first retrieval path before generic context
- card state indexed by due/priority/energy domain
- feedback retrieval by context type and recency

---

## Build phases

### Phase A: Foundation (Day 0 overnight)
- schema + migration scripts
- service skeletons for Decision OS / Board / Feedback
- internal API contracts
- baseline dashboard stubs (board view + calendar tab)

### Phase B: Functional core
- board CRUD + lane transitions + WIP constraints
- night-before planner
- feedback capture endpoint + confidence update logic
- decision capture + outcome linkage

### Phase C: Integrations + automation
- Slack/Telegram inbound task signal mapping
- email draft linkage
- Motion adapter research + first connector scaffolding
- cron automation for nightly plan + daily review

### Phase D: Guardrails + observability
- auto-draft mode defaults
- policy checks for future auto-apply
- health dashboards + drift alerts
- weekly Keep/Kill/Test synthesis report

---

## Success metrics
- >=80% of meaningful tasks represented as cards
- >=70% daily plan completion confidence calibration tracked
- <=2 unresolved high-priority cards older than 7 days
- measurable reduction in context-switching and dropped follow-ups
- weekly decision calibration report generated automatically

---

## Risks and controls
- Risk: over-structure overhead
  - Control: keep capture minimal, infer where possible
- Risk: integration complexity
  - Control: staged adapters + explicit capability flags
- Risk: noisy feedback prompts
  - Control: context-sensitive trigger throttling
- Risk: trust regression on automation
  - Control: auto-draft default + policy gates for auto-apply

---

## Immediate execution checklist
1. Create migration set for Decision OS + Board + Feedback entities
2. Add dashboard nav stubs: Board / Calendar / Review
3. Implement nightly planner job (draft mode)
4. Implement feedback event API + post-task trigger hook
5. Add Slack + Telegram task signal ingestion bridge
6. Define Motion connector contract + auth placeholder

