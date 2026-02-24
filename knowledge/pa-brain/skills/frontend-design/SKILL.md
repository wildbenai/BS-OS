---
name: frontend-design
description: Create distinctive, production-grade frontend interfaces with high design quality. Use when the user asks to build web components, pages, or applications. Generates creative, polished code that avoids generic AI aesthetics. Supports React + Node and HTML + Tailwind implementations.
---

# Frontend Design

## Workflow

### Step 1: Establish Creative Direction

Before writing any code, define a bold visual direction. Ask or infer:
- What is the emotional tone? (e.g., premium, playful, minimal, bold)
- What is the brand context? (check soul.md or user's design language if available)
- What are the reference points? (existing sites, styles, eras)

Commit to a strong direction. Generic is worse than polarising.

### Step 2: Define the Visual System

Establish these before implementation:

**Typography**
- Select a type pairing with clear hierarchy (display + body)
- Define scale, weight usage, and letter-spacing intentionally
- Avoid system font defaults unless deliberately chosen

**Colour**
- Build a constrained palette (max 5-6 colours including neutrals)
- Define primary, secondary, accent, and background roles
- Ensure sufficient contrast ratios for accessibility

**Spatial Composition**
- Use generous whitespace — more than feels necessary
- Establish a consistent spacing scale
- Create visual rhythm through repetition and variation

**Motion** (if applicable)
- Subtle, purposeful transitions only
- Ease-out for entrances, ease-in for exits
- Never animate for the sake of it

### Step 3: Reject AI Genericism

Before finalising any design, check against this list. If any are true, redesign:
- Default drop shadows with no design intent
- Generic gradient backgrounds
- Stock-photo-energy hero sections
- Bootstrap/Tailwind default component styling with no customisation
- Centred text blocks with no spatial logic
- Generic card grids with no visual hierarchy

### Step 4: Implement

Build with available tools:
- **React + Node**: For full applications and interactive components
- **HTML + Tailwind**: For static pages, landing pages, and slides

Production standards:
- Responsive by default (mobile-first)
- Semantic HTML
- Accessible (ARIA labels, keyboard navigation, contrast)
- Clean component structure — no monolithic files
- CSS/Tailwind classes should be readable and intentional

### Step 5: Review

Before delivering, verify:
- [ ] Does it look like a human designer made it?
- [ ] Is the typography hierarchy clear at a glance?
- [ ] Is there enough whitespace?
- [ ] Would this feel at home in a premium brand context?
- [ ] Does it work on mobile?

## Rules

- Bold direction first, refinement second.
- Whitespace is a feature, not wasted space.
- Every visual choice should be intentional and defensible.
- If it looks like every other AI-generated site, start over.
