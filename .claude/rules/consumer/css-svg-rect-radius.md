---
paths:
  - "**/*.vue"
  - "**/*.css"
  - "**/*.svg"
---

# Round SVG rect ends with an exact `ry`, never an oversized `rx`

For fully round ends on an SVG `<rect>`, set `ry` to exactly half its height and `rx: auto`. Never
use `rx: 100vw` (or any radius bigger than half the height) the way CSS `border-radius` allows.

Why: SVG clamps `rx` to half the width and `ry` to half the height separately, so an oversized
radius draws elliptical ends on anything wider than tall. `PendingEffect`'s line around a pill
button did this until 2026-11-29. Detail: skill `css-icon-geometry.md` (srcdev-nuxt-components),
"Nested radii".
