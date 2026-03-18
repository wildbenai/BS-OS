# Theme System v2 — Quick Before/After Notes

## Before
- Theme behavior was primarily accent tinting with shared base surfaces.
- Most component surfaces (topbar/cards/forms/dialogs/calendar) looked nearly identical across themes.
- Theme-specific styling concentrated on member chips and lightweight effects.
- Visual hierarchy was functional but stylistically flat.

## After
- Full tokenized theme system: semantic + component tokens.
- Distinct style language per user type:
  - **default**: dark digital, high signal, crisp professional contrast.
  - **wife**: warm premium light UI with rose/peach accents and elegant depth.
  - **kid-unicorn**: airy playful blue/lilac whimsical palette with readable contrast.
  - **kid-sunshine**: bright yellow/fairy warmth with strong text clarity.
- Theme application spans complete app shell:
  - top bar, tabs, cards, board lanes
  - calendar cells/chips/week slots/day timeline
  - dialogs/modals
  - review queue panels
  - buttons/forms/inputs/focus states
- Theme preview/member filter now always resolves to an explicit active body theme class for predictable rendering.
- Reduced motion support strengthened to disable non-essential transitions/animations globally.
