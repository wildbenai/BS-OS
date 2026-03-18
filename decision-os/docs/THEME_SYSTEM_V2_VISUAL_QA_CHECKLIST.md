# Theme System v2 — Visual QA Checklist

Use this checklist for each theme: **default**, **wife**, **kid-unicorn**, **kid-sunshine**.

## Setup
- [ ] Open app on Board, Family Calendar, Review Queue, Planning Intel, Group + Access.
- [ ] Test desktop + mobile width (<640px).
- [ ] Test with and without `prefers-reduced-motion`.

## Core readability
- [ ] Body text contrast is readable on all surfaces.
- [ ] Metadata (`muted`, `card-sub`, labels) remains legible.
- [ ] Inputs/selects/textarea text has sufficient contrast in all states.

## Navigation + top shell
- [ ] Top bar remains readable with sticky behavior.
- [ ] Active tab is obvious at a glance.
- [ ] Badge text/background contrast passes visual check.

## Board + cards
- [ ] Lane boundaries are clear.
- [ ] Card hierarchy: title > status > metadata > description.
- [ ] Quick action buttons are discoverable and not visually noisy.
- [ ] Drag drop target state is visible.

## Calendar (month/week/day)
- [ ] Calendar headers/day numbers are readable.
- [ ] Cells are visually separated without heavy clutter.
- [ ] Event/task chips are readable and clickable.
- [ ] Member-themed chips are distinguishable from each other.
- [ ] Week slot selection highlight is clear.
- [ ] Day timeline bars remain legible at small widths.

## Dialogs + forms
- [ ] Modal backdrop and panel depth feel clear.
- [ ] Form labels and controls are readable.
- [ ] Focus-visible ring appears on keyboard navigation.
- [ ] Disabled controls look disabled but still understandable.

## Review queue + planning panels
- [ ] Review focus card state is visible.
- [ ] Queued batch state is distinguishable.
- [ ] Conflict/warning/destructive colors remain legible in every theme.

## Motion + accessibility
- [ ] Chip animations are subtle and non-distracting.
- [ ] Completion burst appears only when expected.
- [ ] With reduced motion enabled, animations/transitions are effectively removed.

## Regression safety
- [ ] Role behavior unchanged (non-owner still read-only).
- [ ] Family settings save/load still works for theme + animation + birthday.
- [ ] No changes to sailing-dashboard.
