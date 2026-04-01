# Model Fallback + Cost Policy (v1)

## Objective
Keep service available during provider instability and reduce cost risk.

## Tiers
- Tier A (primary): high-quality model for deep work and high-stakes decisions.
- Tier B (fallback): cheaper model for routine summaries/status/report formatting.
- Tier C (degraded): minimal model or template-only responses for continuity.

## Routing rules
1. Try Tier A first for normal interactive work.
2. On transient provider failure (server_error/429), retry with backoff.
3. If repeated failures in short window, downgrade non-critical tasks to Tier B.
4. If instability persists, enter degraded mode (Tier C + concise responses + queueing).

## Cost controls
- Prefer light-context for routine periodic tasks.
- Keep non-critical digests deterministic/scripted where possible.
- Cap long verbose outputs unless explicitly requested.
- Batch low-priority requests into queue mode during heavy periods.

## Safety
- High-stakes tasks do not silently downgrade without explicit note.
- Preserve audit trail for model/routing decisions.

## Manual override protocol
- `OVERRIDE_PRIORITY` => keep Tier A despite load for urgent critical request.
- `COST_SAVE_MODE` => route routine tasks to Tier B for the current session window.
