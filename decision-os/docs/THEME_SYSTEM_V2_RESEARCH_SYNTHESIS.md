# Theme System v2 — Research Synthesis

## Scope
Decision OS visual redesign inspired by commercial family/calendar/productivity products, translated into implementation-ready UI rules and a strategy matrix for four user types.

## Commercial pattern comparison (practical extraction)

| Product family | Strong patterns observed | Pitfalls avoided in v2 |
|---|---|---|
| Google Calendar / Apple Calendar | Dense scheduling surfaces with clear hierarchy via typography scale + low-noise cell chrome; event chips use contrast + shape before color | Over-decorating calendar cells; low contrast chips on busy backgrounds |
| Notion Calendar / Motion / Sunsama | Calm planning surfaces; cards with restrained elevation; focused status chips; command-first top controls | Flat monochrome UIs that hide action priority |
| Cozi / FamilyWall | Family-friendly visual grouping (member identity colors, quick-add actions, obvious upcoming agenda) | Childlike visuals that reduce readability for adults |
| Todoist / TickTick / Linear | Clear interaction states (hover/focus/active/disabled), compact controls, strong completion cues | Excessive animation, weak keyboard/focus support |

---

## Practical UI rules applied

### 1) Hierarchy
1. **Three visual layers only**: app frame, surfaces, actionable units.
2. **Section headers > card titles > metadata** via weight + size, not color alone.
3. **Action priority**: primary actions get higher contrast and proximity to context; destructive actions stay explicit (`danger`) but visually secondary until hover/focus.

### 2) Spacing & layout rhythm
1. Base spacing scale tokenized (`2xs`→`xl`) for consistency.
2. Board lanes and calendar cells keep fixed minimum heights for scan stability.
3. Dense contexts (calendar/week grid) use tighter chip padding than forms/modals.

### 3) Typography
1. Distinct display and body stacks.
2. Monospace only for time-like data.
3. Uppercase + letterspacing only for micro-labels and tab-level nav.

### 4) Color system
1. Semantic tokens first (`bg/surface/text/border/accent`) then component tokens (`tab-active-bg`, `hero-bg`, etc).
2. Theme variance is **structural**, not hue-only: different background treatment, shadow style, surface gradients, and active-state energy.
3. Chip colors remain role-meaningful while member theme overlays preserve identity.

### 5) Motion
1. Micro-interactions prioritized over macro transitions.
2. Distinct personality animations only where stateful (member chips + completion sparkle).
3. `prefers-reduced-motion` disables all non-essential animation/transition.

### 6) Component states
1. All controls define: default, hover, active, disabled, focus-visible.
2. Focus rings are high contrast and theme-aware (`--outline`).
3. Review queued/focus and calendar selection states use explicit borders + inset cues.

---

## Theme strategy matrix by user type

| User type | Emotional goal | Visual language | UX constraints |
|---|---|---|---|
| **default** (dark digital professional) | High signal, control, low-noise operations | Deep navy canvas, cool cyan accents, restrained glass/elevation, crisp edges | Maintain scanning speed on board/calendar, low visual fatigue |
| **wife** (warm elegant premium) | Calm, premium, family-warmth without clutter | Soft neutral light base, rose/peach accents, warm gradients, gentle shadows | Preserve dense information readability and clear action affordances |
| **kid-unicorn** (playful whimsical readable) | Fun + imaginative + still legible | Sky/lilac palette, airy gradients, rounded surfaces, colorful active states | Keep contrast on text/chips high; avoid pastel-on-pastel failures |
| **kid-sunshine** (bright cheerful fairy readable) | Cheerful optimism and “sunny” identity | Cream/yellow base, honey accents, bright highlights, soft golden depth | Prevent yellow washout; ensure dark enough text and borders |

---

## Translation to implementation

- Introduced tokenized theme architecture in `client/styles.css`:
  - global semantic tokens
  - per-theme overrides (`body`, `.theme-page-wife`, `.theme-page-kid-unicorn`, `.theme-page-kid-sunshine`)
  - component-level tokens for tabs/cards/calendar/dialog/hero
- Applied theme tokens across:
  - top bar
  - tabs
  - cards and board lanes
  - calendar cells/chips (month/week/day timeline)
  - dialogs/modals
  - review queue surfaces
  - buttons/forms/inputs
- Preserved role logic and all functional JS paths.
- No sailing-dashboard changes.
