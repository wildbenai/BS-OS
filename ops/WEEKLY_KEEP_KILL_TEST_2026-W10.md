# Weekly Keep/Kill/Test — 2026-W10

## KEEP
- **trading-core** (owner: skippy)
  - Why: Gate now passing with zero runtime errors.
  - Next checkpoint: daily 08:00 AEST digest.
- **decision-os-segregation** (owner: skippy)
  - Why: Separate app running on :3100 with usable v0.
  - Next checkpoint: migration cleanup + v1 polish.
- **gmail-ai-reply** (owner: skippy)
  - Why: Resolver-first context wiring complete, draft-only safety intact.
  - Next checkpoint: daily loop health + weekly quality sample.

## KILL / DEFER
- **breakout_20 emphasis inside trading stack** (owner: skippy)
  - Why: negative slippage sensitivity and drag.
  - Action: keep disabled/de-risked until new evidence.

## TEST
- **trading-hi** (owner: skippy)
  - Hypothesis: regime/spread/volume guardrails can produce safe useful signals.
  - Next checkpoint: daily watchdog + weekly slippage review.
- **browser-operator-v2** (owner: skippy)
  - Hypothesis: unified browser decision matrix + fallback improves reliability.
  - Next checkpoint: kickoff after Decision OS build stabilization.
- **rag-lifeos** (owner: skippy)
  - Hypothesis: quality pass prevents retrieval drift as complexity grows.
  - Next checkpoint: weekly eval benchmark.

## ONE THING TO AVOID
- Opening new build fronts before weekly checkpoint closes on current high-priority fronts.
