# Decision OS

Standalone personal operating system for decisions, task flow, planning blocks, and structured review loops.

> Segregated from `sailing-dashboard` by design.

## What ships now

- **Board tab (Trello-grade card behavior)**
  - Lanes: Inbox / This Week / Today / Doing / Waiting / Delegated / Done
  - Card CRUD + drag/drop lane transitions
  - **Today cap = 5** enforced in UI + API
  - Card fields: title, notes, long-form description, optional scheduled date/time, review mode + review prompt
  - Card detail modal includes:
    - checklist with sub-tasks (add/toggle/delete)
    - comments
    - per-card activity log (create/edit/move/checklist/comment/review)
- **Done → Review intercept**
  - Moving a card to `Done` auto-creates a pending review queue item (one pending item per card)
  - Review mode can be per-card (`yesno`, `score`, `emoji`) or inherited from global default
  - Review prompts include card prompt + completed checklist prompts
- **Review Queue tab**
  - Shows completed tasks waiting for review (not generic freeform feedback)
  - Each queue item renders controls based on configured review mode + optional note
  - Submissions are saved as review results linked to card + timestamp
- **Calendar tab (actual month grid)**
  - Month grid view with prev/next navigation
  - Overlays planning blocks and scheduled task cards by date/time
  - Click an item to open detail (edit/delete blocks or jump to task detail)
- **Local persistence**
  - JSON store at `data/store.json`
  - Safe backward-compatible normalization on load for older store versions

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
- `PATCH /api/settings`
- `GET/POST/PATCH/DELETE /api/cards`
- `POST /api/cards/:id/comments`
- `POST /api/cards/:id/checklist`
- `PATCH/DELETE /api/cards/:id/checklist/:itemId`
- `GET /api/activity`
- `GET/POST/PATCH/DELETE /api/blocks`
- `GET /api/review/queue`
- `POST /api/review/respond`
- `GET /api/review/results`

## Data model additions

`data/store.json` now includes:
- `settings.defaultReviewMode`
- `reviewQueue[]`
- `reviewResults[]`
- `activity[]`
- enriched `cards[]` with `description`, `comments[]`, `checklist[]`, scheduling + review fields

## Docs

- `docs/browser-operator-v2-decision-matrix.md`
- `docs/browser-operator-v2-starter-harness.md`
