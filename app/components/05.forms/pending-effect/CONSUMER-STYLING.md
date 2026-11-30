# PendingEffect — Consumer Styling Guide

`PendingEffect` draws an animated dashed line around a button while it is busy. You don't use it
directly: `InputButton` renders it when `has-pending-effect` is set, and it animates while
`is-pending` is true.

```vue
<InputButton button-text="Save" has-pending-effect :is-pending="saving" />
```

The CSS keys off the host button's state attributes: `.input-button[data-pending-effect]` (added by
`has-pending-effect`), `[data-pending]`, `[data-icon-only]`, `[data-pill]` and
`[data-variant="inline"]` (an inline button isn't rounded, so its line isn't either). The SVG
itself is `.pending-effect-container`.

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
| `--pending-effect-line-length` | `20` | Length of each dash, unitless, in hundredths of the perimeter: the pattern repeats every `50`, so there are always two dashes per lap whatever the button's size. Values above `50` give a solid line |
| `--pending-effect-blur-color` | `var(--theme-surface)` | Colour of the soft glow behind the line |
| `--pending-effect-blur-size` | `0rem` | Glow width and blur radius. `0rem` turns the glow off; try `0.3rem` |
| `--pending-effect-offset` | `1rem` | How far the line sits outside the button's outer edge (total, split across both sides) |
| `--pending-effect-border-radius` | `--button-border-radius` plus half of `--pending-effect-offset` (`0.7rem`) | Corner radius of the line, concentric with the button's corners |
| `--pending-effect-border-radius-pill` | half the line's height | Corner radius on a pill button (`is-pill`, fully round) |
| `--pending-effect-border-radius-icon-only` | `--button-border-radius-icon-only` plus half the offset, capped at half the line's height (a circle by default) | Corner radius on an icon-only button |
| `--pending-effect-animation-duration` | `3000ms` | Time for one loop of the animation |

The line is an SVG `<rect>`, whose corner radii clamp on each axis separately (CSS `border-radius`
scales them together). A radius bigger than half the line's height, such as `100vw`, clamps to half
the width across and half the height down, so the ends turn elliptical. The defaults cap the radius
at half the height; keep your overrides at or below it.

The colour defaults use `--theme-surface` resolved on the SVG, which carries the button's
`data-theme`, so `theme="error"` etc. recolours the line automatically.

> **Changed 2026-11-30 (review)**: `--pending-effect-line-length` is unitless (`20`, was `2rem`). The
> rect has `pathLength="100"`, so the old rem values were already read as hundredths of the
> perimeter, and only lined up while `1rem` was exactly 10px. Replace `2rem` with `20`, `3.5rem` with
> `35`, and so on. The line is measured from the button's outer edge (it sat inside the border by
> `--button-border-width`). Under reduced motion it now shows, still, instead of hiding. The host no
> longer gets `pointer-events: none` while pending: `InputButton` blocks activation itself, so clicks
> no longer fall through to whatever is underneath. The icon-only radius follows
> `--button-border-radius-icon-only`, and on an icon-only pill the icon-only token now wins.
>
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

Under `prefers-reduced-motion: reduce` the line shows but doesn't move, so the pending state is
still visible. Blocking a second click is `InputButton`'s job: while `is-pending` it swallows
activation (mouse, touch, Enter, Space, implicit form submission) and sets `aria-busy` and
`aria-disabled`, with or without `has-pending-effect`.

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

