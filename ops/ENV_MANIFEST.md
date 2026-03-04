# Environment Manifest (Workspace)

## Hosts / Services
- OpenClaw workspace root: `/home/ubuntu/.openclaw/workspace`
- Sailing Dashboard service: `sailing-dashboard.service`
- Decision OS app: Node Express app (`decision-os/server/index.js`)

## Ports
- 3000: sailing-dashboard (public via SG allowlist)
- 3100: decision-os (public via SG allowlist for Ben IPs)
- 22: SSH (allowlist)
- 18789: OpenClaw related (allowlist)

## Key Paths
- `sailing-dashboard/`
- `decision-os/`
- `web-operator/`
- `trading/`, `trading-hi/`
- `ops/`, `projects/`, `memory/`

## Cron Map (system crontab)
- Gmail AI reply loop: every 3 min
- Archive cold data: daily 02:27
- RAG phase B daily: daily 03:11
- Trading campaign: weekdays every 15 min
- Trading-hi campaign: weekdays every 5 min
- Trading watchdog: hourly at :17
- Trading digest build: weekdays 07:45
- Fronts compact build: weekdays 07:46
- Fronts digest send: weekdays 07:55
- Trading digest send: weekdays 08:00

## Secrets / Env (expected)
- `AGENTMAIL_API_KEY` (future)
- Trading keys in `trading/.env` and `trading-hi/.env`
- Gmail token under `integrations/gmail/token.json`

## Portability Notes
- Keep `.env.example` files canonical in each project.
- Prefer file-based state snapshots + import/export tooling.
