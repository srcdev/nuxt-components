# PendingEffect Component

## Overview

`PendingEffect` is a decorative SVG that draws an animated dashed line around a busy button. It
is an internal part of `InputButton`: set `has-pending-effect` on the button and toggle
`is-pending`. Don't render it on its own. Its CSS depends on the host being `.input-button[data-pending-effect]`
(and `position: relative`, which that rule provides), plus `[data-pending]` to show and animate it.
Those were the classes `.pending-effect` and `.is-pending` until 2026-10-17.

```vue
<InputButton button-text="Submit" type="submit" has-pending-effect :is-pending="submitting" />
```

---

## Props reference

| Prop (template form) | Type | Default | Notes |
|------|------|---------|-------|
| `theme` | `"default" \| "success" \| "error" \| "warning"` | `"default"` | Set as `data-theme` on the SVG, so the `--theme-surface` colour defaults follow the theme. `InputButton` passes its own `theme`. |
| `:style-class-passthrough` | `string \| string[]` | `[]` | Extra classes on the SVG. Not forwarded by `InputButton`. |

No slots, no events.

---

## Behaviour

- Hidden (`opacity: 0`) until the host has `[data-pending]`.
- The host must not clip overflow: the line is drawn outside the host's edge. `InputButton`
  sets `overflow: hidden` on buttons generally, and switches it to `visible` when
  `[data-pending-effect]` is present. Before 2026-09-26 it didn't, so the effect never rendered at all.
- Under `prefers-reduced-motion: reduce` it shows still (2026-11-30; it used to hide, leaving no pending cue).
- `aria-hidden="true"` and `focusable="false"`: it is decorative. `InputButton` sets `aria-busy`
  and `aria-disabled` while pending and swallows activation itself; this component no longer sets
  `pointer-events: none` on the host, which let clicks fall through to whatever was underneath.
- Dash values are hundredths of the perimeter (`pathLength="100"`): `--pending-effect-line-length`
  is unitless (default `20`, period `50`), so a lap always shows two dashes.
- The SVG is placed from the host's outer edge (it adds `--button-border-width`, since an absolute
  child is positioned against the padding box).
- The dash animation runs on the SVG's own rects. It used to run on the host button, and because
  `stroke-dashoffset` is inherited, it also animated the stroke of any SVG icon inside the button.

---

## Styling

Full table in `app/components/05.forms/pending-effect/CONSUMER-STYLING.md`. Public tokens:
`--pending-effect-line-color|line-thickness|line-length`, `--pending-effect-blur-color|blur-size`,
`--pending-effect-offset`, `--pending-effect-border-radius|border-radius-pill|border-radius-icon-only` (the default radius is the button's, or its icon-only radius, plus half the offset, capped at half the line's height with `rx: auto`, since SVG clamps rx and ry separately and `100vw` turns elliptical; pills are fully round),
`--pending-effect-animation-duration`. All read with fallbacks at the point of use, so they can
be set on any ancestor.

---

## History

**Migrated 2026-09-26** (0/5 → full compliance):

- Tokens renamed to `--pending-effect-*` (were `--pending-line-*`, `--pending-blur-*`,
  `--pending-offset`, and the generic `--animation-speed`). They used to be declared on the host
  button, which blocked any override set on a parent. No consumer overrode the old names.
- Inner classes prefixed (`.pending-effect-container|blur|line`), keyframes renamed from the
  generic `stroke-dashoffset` to `pending-effect-dash`.
- Animation moved from the host button to the rects (see Behaviour).
- Corner radius became a public token; removed a dead base `stroke: black; stroke-width: 0.5rem`
  that both rects always overrode.
- SVG is now `aria-hidden`; `styleClassPassthrough` changes after mount are picked up.
