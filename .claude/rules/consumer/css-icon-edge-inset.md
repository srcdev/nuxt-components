---
paths:
  - "**/*.vue"
  - "**/*.css"
---

# Icons at a control's edge are inset equally on every side

When a button, pill, badge or field has an icon at its start or end, derive that side's inline
padding so the icon sits as far from the side as from the top and bottom:
`padding-block + (content height − icon size) / 2`. Never hardcode it, and never reuse the text
side's padding. Derive the icon-to-label gap from the text-side padding, and a nested rounded shape's
radius from the inner radius plus the gap between them.

Why: a fixed icon-side padding put pill icons off the centre of their rounded ends and made
icon-only pills oval (`DisplayPill`, `InputButton`, fixed 2026-11-29). Detail and formulas: skill
`css-icon-geometry.md` (srcdev-nuxt-components).
