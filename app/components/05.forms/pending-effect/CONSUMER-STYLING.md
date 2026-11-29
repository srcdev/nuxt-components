# PendingEffect — Consumer Styling Guide

`PendingEffect` draws an animated dashed line around a button while it is busy. You don't use it
directly: `InputButton` renders it when `has-pending-effect` is set, and it animates while
`is-pending` is true.

```vue
<InputButton button-text="Save" has-pending-effect :is-pending="saving" />
```

The CSS keys off the host button's state attributes: `.input-button[data-pending-effect]` (added by
`has-pending-effect`), `[data-pending]`, and `[data-icon-only]`. The SVG itself is
`.pending-effect-container`.

> **Changed 2026-10-17**: these were the classes `.pending-effect`, `.is-pending` and `.icon-only`
> until `InputButton` moved its state to `data-*` attributes.

The line sits outside the button's edge, so nothing around it may clip overflow. `InputButton`
sets `overflow: visible` on itself when `has-pending-effect` is on, but an ancestor with
`overflow: hidden` and no spare room (e.g. a tight card or table cell) will still cut it off.

## Public token API

Set these on the button or any ancestor. Every token is read with its fallback at the point of
use, so an override anywhere up the tree applies.

| Token | Default | Controls |
|---|---|---|
| `--pending-effect-line-color` | `var(--theme-surface)` | Colour of the moving line |
| `--pending-effect-line-thickness` | `0.1rem` | Line stroke width |
| `--pending-effect-line-length` | `2rem` | Length of each dash (the dash pattern repeats every `5rem`) |
| `--pending-effect-blur-color` | `var(--theme-surface)` | Colour of the soft glow behind the line |
| `--pending-effect-blur-size` | `0rem` | Glow width and blur radius. `0rem` turns the glow off; try `0.3rem` |
| `--pending-effect-offset` | `1rem` | How far the line sits outside the button edge (total, split across both sides) |
| `--pending-effect-border-radius` | `--button-border-radius` plus half of `--pending-effect-offset` (`0.7rem`) | Corner radius of the line, concentric with the button's corners |
| `--pending-effect-border-radius-pill` | half the line's height | Corner radius on a pill button (`is-pill`, fully round) |
| `--pending-effect-border-radius-icon-only` | half the line's height | Corner radius on an icon-only button (fully round) |

The line is an SVG `<rect>`, whose corner radii clamp on each axis separately (CSS `border-radius`
scales them together). A radius bigger than half the line's height, such as `100vw`, clamps to half
the width across and half the height down, so the ends turn elliptical. Keep pill and icon-only
overrides at or below half the height.
| `--pending-effect-animation-duration` | `3000ms` | Time for one loop of the animation |

The colour defaults use `--theme-surface` resolved on the SVG, which carries the button's
`data-theme`, so `theme="error"` etc. recolours the line automatically.

> **Changed 2026-11-29**: pill buttons drew the line with the fixed `0.8rem` corner radius, so it
> sat square-cornered around the rounded button; it now follows the pill. The icon-only default
> changed from `100vw` to half the line's height, which draws the same circle on a square button. The default radius on
> other buttons is the button's own radius plus the gap the line sits outside it (`0.7rem`, was
> `0.8rem`), so its corners stay concentric when `--button-border-radius` changes.

Private tokens (not public API): `--_container-offset` (the SVG's overflow allowance, used for
positioning maths), `--_offset` (the resolved `--pending-effect-offset`) and `--_round-radius` (half the line's height, the default for the pill and icon-only radii).

> **Changed 2026-09-26**: tokens were renamed from `--pending-line-color`, `--pending-line-thickness`,
> `--pending-line-length`, `--pending-blur-color`, `--pending-blur-size`, `--pending-offset` and
> `--animation-speed` to the `--pending-effect-*` names above. The old ones were declared on the
> button itself, so setting them on a parent element had no effect. Inner classes were renamed
> from `.pending-container`/`.pending-blur`/`.pending-line` to `.pending-effect-*`, and the
> keyframes from `stroke-dashoffset` to `pending-effect-dash`.

---

## Reduced motion

Under `prefers-reduced-motion: reduce` the effect stays hidden. The host button still gets
`pointer-events: none` while `[data-pending]` is set, from this component's CSS, so it can't be
clicked twice.

---

## Global theming

```css
:where(html) {
  --pending-effect-line-thickness: 0.2rem;
  --pending-effect-blur-size: 0.3rem;
}
```

---

## Local overrides

Set the tokens above on an element you own (a page or section class, or a class added with
`:style-class-passthrough`): they inherit down into the component. Keep the block **unlayered** (no
`@layer` wrapper) so it beats the library's `@layer components`. If your own file uses
`<style scoped>`, tokens set on your element still work, but selectors that reach inside the component need
`:deep()`. Patterns and examples: `.claude/skills/component-local-style-override.md`.

### Page or section

```css
.checkout-page {
  --pending-effect-line-color: var(--gold-05);
  --pending-effect-animation-duration: 2000ms;
}
```

---

## Class passthrough

`:style-class-passthrough` adds classes to the SVG. `InputButton` doesn't forward it, so this
only matters if you render `PendingEffect` yourself.

