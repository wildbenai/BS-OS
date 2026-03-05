# BS.OS v1 Feature Matrix

Date: 2026-03-05
Status: Draft approved for execution

## Must Have (build now)

1. Multi-user family model
- Users, groups, memberships
- Roles: owner, adult-member, member, child
- Strict default permissions (read-only for non-owner unless elevated)

2. Trello-grade task cards
- Title, description, comments, activity log
- Checklist with subtasks
- Lane transitions with Today-cap enforcement

3. Review-linked completion loop
- Done -> Review queue intercept
- Per-task review mode (yes/no, 1-5, emoji)
- Optional note + timestamp + linked outcome

4. Calendar foundation
- Week view (high detail)
- Month view (dense summary)
- Task + planning block overlays by date/time

5. Integration baseline
- Google Calendar read-first adapter (no write by default)
- Import external events into BS.OS view with source labels

6. Safety + control
- No outbound invites/messages for family while in placeholder mode
- Clear audit log for changes

---

## Should Have (next wave)

1. Calendar quality
- Drag/drop reschedule
- Conflict detection + suggestions
- Recurrence exceptions UI

2. Planning engine
- Night-before planner
- Morning adjustment pass
- Suggested time blocks from task constraints

3. Collaboration quality
- Per-group notifications
- Mention/assignment on cards/comments
- Better mobile-first controls for review queue

4. Integration expansion
- Motion read-first adapter
- Google optional draft-write path (approval-gated)

---

## Killer Features (signature)

1. Decision-linked calendar
- Events can reference decisions and expected outcomes

2. Outcome learning loop
- Every completed task can be reviewed and fed into calibration
- Insights surface what execution patterns work best for Ben/family

3. Council-assisted planning
- Rook/Ledger/Forge/North provide scoped advice in planning/review cycles

4. Family operating mode
- Household-level dashboard: today priorities, schedule conflicts, pending decisions

---

## Defer (avoid bloat now)

1. Full multi-tenant SaaS hardening
2. Public sharing/marketplace features
3. Advanced billing/subscription features
4. Complex AI autonomy for irreversible actions
5. Multi-bot council identity split

---

## Success criteria for v1

- Core family users/groups/roles work with strict defaults
- Week + month calendar views are usable on desktop + phone
- Task completion review loop is active and attached per task
- Google read sync visible in BS.OS calendar
- No accidental outbound invites/messages in placeholder mode
