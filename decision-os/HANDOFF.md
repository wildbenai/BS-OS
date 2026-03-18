# BS.OS / SuttonOS Handoff

This project is an evolving personal family operating system.

## Current state
- Port: `3100`
- Runtime: Node/Express + static client
- Storage: `data/store.json`
- Key features implemented:
  - Trello-grade cards (description/comments/checklist/activity)
  - Done -> Review queue with per-task review modes
  - Week/month calendar, quick add, recurrence support
  - Member profiles + group scaffolding + strict role checks
  - Print preview + weekly/monthly print endpoints (HTML/PDF path)

## Important constraints
- No outbound family invites/messages by default
- Strict write permissions for non-owner roles
- Keep `sailing-dashboard` separate; this repo is standalone

## First commands on a fresh host
```bash
npm install
PORT=3100 npm start
```

## Smoke test
```bash
npm run test:smoke
```

## Portability artifacts
- `docs/SUTTONOS_TECH_SPEC_V1.md`
- `docs/AWS_CUSTOM_DOMAIN_RUNBOOK.md`
- export/import scripts in `scripts/`

## Next priority
- GitHub remote backup push
- PDF rendering binary setup (`npx playwright install chromium`) where needed
- UX validation loop with Ben feedback
