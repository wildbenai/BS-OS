# Decision OS

Standalone personal operating system for decisions, task flow, planning blocks, and feedback loops.

> Segregated from `sailing-dashboard` by design.

## What ships in this v0

- **Board tab**
  - Lanes: Inbox / This Week / Today / Doing / Waiting / Delegated / Done
  - Create, move (drag/drop), edit, delete cards
  - **Today cap = 5** enforced in both UI and API
- **Calendar tab**
  - Simple planning block CRUD (create/edit/delete)
- **Review tab**
  - Feedback capture controls: emoji, yes/no, 1-5 score
  - Recent feedback list
- **Local persistence**
  - JSON store at `data/store.json`

## Run

```bash
cd /home/ubuntu/.openclaw/workspace/decision-os
npm install
npm start
```

Open: `http://localhost:3000`

## Dev mode

```bash
npm run dev
```

## API summary

- `GET /api/meta`
- `GET/POST/PATCH/DELETE /api/cards`
- `GET/POST/PATCH/DELETE /api/blocks`
- `GET/POST /api/feedback`

## Docs

- `docs/browser-operator-v2-decision-matrix.md`
- `docs/browser-operator-v2-starter-harness.md`
