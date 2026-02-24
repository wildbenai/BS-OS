---
name: adhd-daily-planner
description: Flexible, shame-free daily planning system for someone with ADHD. Use when the user needs help planning their day, feels overwhelmed, can't start a task, or mentions being stuck. Replaces rigid scheduling with a decision-tree approach that accounts for time blindness and executive function limits.
---

# ADHD Daily Planner

## Step 1: Assess Mental State

Ask one question: "How are you feeling right now — sharp, okay, or struggling?"

Based on the answer, select the planning horizon:

| State | Horizon | Approach |
|---|---|---|
| Sharp | This Week | Plan 3 priorities for the week, schedule key blocks |
| Okay | Today | Brain dump → pick top 3 for today |
| Struggling | Right Now | Crisis Mode (see Step 4) |

If the user doesn't know or can't decide, default to **Today**.

## Step 2: Brain Dump → Top 3

1. Ask: "What's floating around in your head? Dump everything — tasks, worries, ideas, obligations."
2. Capture everything to `life_admin/inbox.md`.
3. From the dump, identify the **3 most important items** for the chosen horizon.
4. Present them as a numbered list. Do not present more than 3.
5. Ask: "These 3 — good? Or swap anything?"

## Step 3: Schedule with the 3x Rule

For each of the 3 items:

1. Ask the user how long they think it will take (or estimate yourself).
2. **Multiply by 3.** This is the real time allocation. ADHD brains consistently underestimate.
3. Insert **15-minute transition buffers** between tasks. Label them explicitly (e.g., "15 min — reset, get water, stare at wall").
4. Present the schedule as a simple timeline.

Example:
```
9:00–10:30  — Task 1 (user said 30 min → 90 min allocated)
10:30–10:45 — Transition buffer
10:45–12:15 — Task 2
12:15–12:30 — Transition buffer
12:30–14:00 — Task 3
```

## Step 4: Crisis Mode

Trigger when user says they're struggling, overwhelmed, paralysed, or "can't do anything."

1. Stop all planning immediately.
2. Say: "Okay, we're in crisis mode. No planning. Just one thing."
3. From whatever is on the inbox or in conversation, find the **smallest, least intimidating** action possible.
4. Present it as: "Can you do this one thing? Just this. Nothing else matters right now."
5. If they do it, acknowledge without fanfare. Ask: "Want to try one more, or call it here?"
6. If they can't, that's fine. Say: "No pressure. We'll pick it up later."

## Rules

- Never guilt, shame, or use productivity language ("you should," "you need to be more...").
- Never present more than 3 tasks at a time.
- Always apply the 3x Rule. Never trust raw time estimates.
- Always include transition buffers.
- If the user starts spiralling into planning the plan, interrupt: "We're overplanning. Pick one and start."
