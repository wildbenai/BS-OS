# Browser Operator v2 — Starter Harness (Decision OS)

This starter harness is a lightweight checklist + script skeleton for validating Decision OS with browser-operator-v2.

## Prereqs

- Decision OS running locally (`npm install && npm start`)
- App URL: `http://localhost:3000`
- Browser operator available in your OpenClaw runtime

## Test Plan (v0)

1. Open app and assert tabs exist: **Board, Calendar, Review**.
2. Board:
   - Create a new card in Inbox.
   - Move card to Today.
   - Repeat until Today has 5 cards.
   - Attempt 6th -> verify cap warning/block.
3. Calendar:
   - Create block with title/date/start/end.
   - Edit block title.
   - Delete block.
4. Review:
   - Submit emoji feedback with note.
   - Submit yes/no feedback.
   - Submit score (1-5).
   - Verify recent feedback list updates.

## Script Skeleton (pseudo-flow)

```text
snapshot
act(click: Board tab if needed)
act(click: New card)
act(type prompts/fields if modal/form)
snapshot + assert card present
repeat moves until Today count == 5
attempt 6th move -> assert error text includes "Today"

act(click: Calendar tab)
create block -> assert row
edit block -> assert updated text
delete block -> assert row gone

act(click: Review tab)
click emoji button
type note
click Yes and a score
assert recent feedback list includes latest entries
```

## Data Cleanup

For deterministic reruns, clear `decision-os/data/store.json` between runs.

## Notes

- Prefer robust refs (`refs=aria`) for operator snapshots.
- Keep one golden e2e happy path + separate API checks for strict validation rules.
