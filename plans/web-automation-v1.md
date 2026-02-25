# Web Automation v1 (Confirm-First)

## Goal
Reliable website automation for shopping + reservations while protecting against accidental/unsafe actions.

## Principles
1. Use Ben's real logged-in browser session (Chrome relay) for account-bound actions.
2. Draft/preview first; explicit confirmation before irreversible actions.
3. Log every sensitive action (target site, item, price, timestamp, confirmation).

## Scope v1
- Amazon: find product -> shortlist -> add to cart (no checkout)
- Booking/reservations: search options -> draft booking details (no payment)

## Flow
1. Ben attaches target tab with OpenClaw Browser Relay.
2. Agent performs search + returns top options.
3. Agent asks explicit confirmation with clear action summary.
4. On confirm, agent executes add-to-cart / form-fill.
5. Agent returns outcome + screenshot reference.

## Safety gates
- Block if suspicious skill flagged unless explicit override.
- No payment submit without separate confirmation.
- If UI uncertain, stop and ask.

## Next implementation tasks
- [ ] Add `amazon` playbook prompt template (search/rank/confirm/add)
- [ ] Add `booking` playbook prompt template (search/rank/confirm/fill)
- [ ] Add action log file `memory/automation-log.md`
