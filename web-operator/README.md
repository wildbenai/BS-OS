# Web Operator v1

Persistent browser worker for website automation beyond API-only integrations.

## What this gives you
- A persistent browser profile (`.profile`) for logged-in sessions
- Scripted website task execution (`tasks/*.json`)
- Confirm-first checkpoints for risky actions
- Execution logs + screenshots in `logs/`

## Setup
```bash
cd /home/ubuntu/.openclaw/workspace/web-operator
npm install
npm run install-browser
```

## First-run login bootstrap
Run headed once (optional) to log into key sites and 1Password extension profile:
```bash
# temporary headed session if needed
PWDEBUG=1 node src/operator.mjs --task ./tasks/example-airbnb-search.json
```

## Run task
```bash
npm run run-task -- ./tasks/example-airbnb-search.json
```

## Policy
Edit `policy.yaml` for:
- auto-approval spend caps
- allowed domains
- required confirmation checkpoints

## 1Password setup (next)
Because this VPS is headless, use one of these:

1) **Recommended now (fast):** keep credentialed actions in your attached Chrome session when needed.
2) **Persistent worker path:** install a lightweight remote desktop (xrdp/noVNC), open the worker profile once, sign in to sites + 1Password, then continue headless.

Operator remains confirm-first for risky actions (`payment_submit`, etc.).

## Stagehand operator path (v2)
For difficult sites (Amazon/Airbnb), you can use Stagehand-based browsing:

```bash
cd /home/ubuntu/.openclaw/workspace/web-operator
npm install
OPENAI_API_KEY=... node src/stagehand_amazon.mjs
```

This still halts at payment checkpoint by design.

## Next steps
- Add site-specific playbooks:
  - `tasks/amazon-add-to-cart.json`
  - `tasks/restaurant-booking.json`
  - `tasks/airbnb-booking.json`
- Add scheduler/queue wrapper for async task intake.
