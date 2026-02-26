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

## 1Password guidance
- Install 1Password browser extension in the persistent profile.
- Keep passkeys/cards in 1Password.
- Operator pauses at checkpoint actions (`payment_submit`, etc.) by design.

## Next steps
- Add site-specific playbooks:
  - `tasks/amazon-add-to-cart.json`
  - `tasks/restaurant-booking.json`
  - `tasks/airbnb-booking.json`
- Add scheduler/queue wrapper for async task intake.
