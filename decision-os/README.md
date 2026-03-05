# Decision OS

Standalone personal operating system for decisions, task flow, planning blocks, and structured review loops.

> Segregated from `sailing-dashboard` by design. Runs on port **3100**.

## What ships now

### Epic 1 — Multi-user groups + permissions
- Persistent `users`, `groups`, `memberships` model in `data/store.json`.
- Strict default permissions: **owner can write**, non-owner roles (`adult/member/child`) are read-only.
- Role enforcement on all write APIs (cards, blocks, settings, reviews, placeholder creation, planner actions).
- Placeholder member support (no outbound invites/messages):
  - `POST /api/access/placeholders`.
- Runtime actor switching in UI (Group + Access tab) via `x-user-id`, `x-group-id` headers.

### Epic 2 — Calendar week+month UX
- Month view: denser day cells, per-day quick-add (`+`) and overflow indicator (`+N more`).
- Week view: detailed slot grid (06:00–21:00) with task/block overlays.
- Week direct manipulation:
  - drag across slots to create a new block
  - drag existing chips to reschedule in-grid
- Day agenda view with per-member grouping and timeline bars.
- Calendar toolbar quick-add: `+ Event` and `+ Task` (reduced clicks).
- Click any item to open linked task/block details.
- Blocks support `linkedCardId`, `source/sourceId`, `eventType`, `ownerUserId`, `seriesId`, `occurrenceIndex`, and `recurrence` metadata.
- Recurrence persistence in backend + update scopes (`single` / `future` / `all`) for block patch/delete semantics.

### Epic 3 — Review-linked completion hardening
- Robust Done→Review intercept:
  - card create in `Done` queues review
  - card move to `Done` queues review
  - card edits while staying `Done` keep review queue robust
- Per-task review defaults:
  - `reviewMode`
  - `reviewTemplateKey`
  - `reviewPrompt` override
- Prompt templates in settings (`quick`, `reflect`, `decision`) + configurable default template key.
- Review queue UX improved with template visibility and richer history panel.

### Epic 4 — Google read-first adapter scaffold (safe)
- Adapter config placeholders under `settings.googleAdapter`.
- Import pathway: `POST /api/integrations/google/import`.
- Source-labeled imported blocks (`source: google` by default).
- Safe fallback mock import when credentials are missing or `mockMode` enabled.
- Write-back hard-disabled (`writeEnabled: false`).

### Should/Killer items implemented
- Today command center panel in Calendar tab:
  - next events
  - due tasks
  - same-day conflicts summary
- Conflict detection suggestions: `GET /api/insights/conflicts` with actionable safe shift hints.
- One-click conflict apply: `POST /api/insights/conflicts/apply` for safe reschedules.
- Review batching mode in UI + keyboard quick actions (`j/k`, `1-5`, `y/n`, `e`).
- Night-before planner pass: `POST /api/planner/night-before`.
- Decision-linked calendar context via `card.decisionContext` and calendar details.
- Council-assisted planning summary hooks: `GET /api/planner/council-summary`.
- Inline productivity UX:
  - double-click card title for inline rename
  - one-click `Today` / `Done` actions on board cards
  - card-level `taskStatus` and `ownerUserId` metadata persisted server-side.

## Run

```bash
cd /home/ubuntu/.openclaw/workspace/decision-os
npm install
npm start
```

Open: `http://localhost:3100`

## Dev mode

```bash
npm run dev
```

## API summary

- `GET /api/meta`
- `GET /api/access`
- `POST /api/access/placeholders`
- `PATCH /api/settings`
- `GET/POST/PATCH/DELETE /api/cards`
- `POST /api/cards/:id/comments`
- `POST /api/cards/:id/checklist`
- `PATCH/DELETE /api/cards/:id/checklist/:itemId`
- `GET /api/activity`
- `GET/POST/PATCH/DELETE /api/blocks`
  - `PATCH /api/blocks/:id?scope=single|future|all`
  - `DELETE /api/blocks/:id?scope=single|future|all`
- `GET /api/review/queue`
- `POST /api/review/respond`
- `POST /api/review/respond-batch`
- `GET /api/review/results`
- `GET /api/insights/conflicts`
- `POST /api/insights/conflicts/apply`
- `POST /api/planner/night-before`
- `GET /api/planner/council-summary`
- `POST /api/integrations/google/import`

## Access control headers

All API calls support:
- `x-user-id`
- `x-group-id`

If omitted, server falls back to default owner in default group.

Non-owner members are read-only by default.
