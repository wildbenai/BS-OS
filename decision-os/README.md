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

### Epic 2 — Family Calendar route + week/month/today UX
- Dedicated Family Calendar route/view: `/family-calendar` (also available in nav tab).
- Month view: denser day cells, per-day quick-add (`+`) and household-friendly chips.
- Week view: detailed slot grid (06:00–21:00) with task/block overlays.
- Today agenda view with per-member grouping and timeline bars.
- Visible quick mode switch: **Today / Week / Month**.
- Visible print actions: `Print week` and `Print month`.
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

### Epic 3.5 — Theme System v2 (full visual redesign)
- Tokenized theme architecture (semantic + component tokens) applied app-wide, not just chip tinting.
- Distinct per-member theme languages:
  - `default`: dark digital professional
  - `wife`: warm, elegant, premium family-friendly
  - `kid-unicorn`: playful whimsical with strong readability
  - `kid-sunshine`: bright cheerful yellow/fairy with readability
- Theme system now styles all major surfaces/components:
  - top bar, tabs, board lanes/cards
  - calendar cells/chips/week slots/day timeline
  - dialogs/modals
  - review queue/planning cards
  - buttons/forms/focus states
- Legacy themes (`unicorn`, `rainbow`, `space`, `dino`) remain accepted and map to modern kid theme families.
- Per-member animation toggle retained; reduced-motion support now globally suppresses non-essential transitions/animations.
- Family settings editor in Group + Access tab controls per-member theme, animation, and birthday.

### Epic 4 — Google read-first adapter scaffold (safe)
- Adapter config placeholders under `settings.googleAdapter`.
- Import pathway: `POST /api/integrations/google/import`.
- Source-labeled imported blocks (`source: google` by default).
- Safe fallback mock import when credentials are missing or `mockMode` enabled.
- Write-back hard-disabled (`writeEnabled: false`).

### Should/Killer items implemented
- Family command center panel in Family Calendar tab:
  - next 24h highlights (events + scheduled tasks)
  - conflict indicators
  - birthday indicators (when birthdays are set on member profiles)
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

## Assign themes per family member

1. Open **Group + Access** tab.
2. In **Family member settings**, pick a theme for each member and toggle animations if wanted.
3. Click **Save** on that member row.
4. Go to **Family Calendar**: chips/timeline immediately reflect each member’s saved theme.
5. Optional: use **Theme Preview** in top bar to preview global visual language across the app shell.

Theme intent docs:
- `docs/THEME_SYSTEM_V2_RESEARCH_SYNTHESIS.md`
- `docs/THEME_SYSTEM_V2_VISUAL_QA_CHECKLIST.md`
- `docs/THEME_SYSTEM_V2_BEFORE_AFTER_NOTES.md`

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
