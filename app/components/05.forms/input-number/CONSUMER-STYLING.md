# InputNumber — Consumer Styling Guide

## Public token API

Every colour token below is `var(--input-number-*, {default})` — set the `--input-number-*` name
to override just this component; leave it unset and it inherits the shared `--theme-input-*`/
`--theme-*` token every other themed component also falls back to. See
`theming-component-token-pattern.md` for why this two-tier shape exists.

This shape mirrors `InputText`'s token set (see its own CONSUMER-STYLING.md) — `InputNumber`
is a native `<input type="number">` sibling to the text-based `InputTextAsNumberField` variant,
and both are meant to look and behave the same way. Border colour also doubles as the divider
colour between the input and an embedded left/right `InputButton` — there's no separate divider
token, same as `InputText`.

| Token | Falls back to | Controls |
|---|---|---|
| `--input-number-surface` | `var(--theme-input-surface)` | Wrapper, input, and embedded-button background |
| `--input-number-surface-hover` | `var(--theme-input-surface-hover)` | Embedded left/right button background on hover |
| `--input-number-border` | `var(--theme-border)` | Border/divider colour (every variant's border, and the divider between the input and an embedded button) |
| `--input-number-border-hover` | the resolved border | 1px wrapper outline colour on mouse hover over the input or either step button (`normal`/`outlined`) |
| `--input-number-shadow` | `var(--form-element-shadow-colour, var(--colour-theme-2))` | Resting shadow ring outside the border (`normal` only; `outlined` uses the outline below). Width is the global `--form-element-shadow-width` (`0.2rem`; `0` removes it) |
| `--input-number-outlined-outline` | `var(--input-number-shadow, …)` | Resting outline colour on the `outlined` variant, which has no shadow ring; red when invalid. Hover and focus switch it to the border and focus colours, so with the 1px border it reads as a 2px border |
| `--input-number-outlined-outline-width` | `0.1rem` | Outline width on the `outlined` variant in every state |
| `--input-number-outlined-outline-offset` | `0` | Outline offset on the `outlined` variant in every state, so it sits flush with the border |
| `--input-number-border-focus` | `var(--theme-border-focus)` | Wrapper outline colour on `:focus-visible` (`normal`/`outlined`), and the embedded button's own `:focus-visible` outline |
| `--input-number-text-color` | `var(--theme-input-text-color-normal)` | Input text colour |
| `--input-number-placeholder-color` | `var(--theme-input-placeholder)` | Placeholder text colour |

Geometry (`--input-padding-block`, `--input-padding-inline`, `--input-min-height`,
`--form-input-border-radius`, `--input-font-size`, etc.) is shared across every `05.forms`
component and untouched by this — see `theming-form-geometry-tokens.md`.

Private (not public API): `--_surface`, `--_border` and `--_border-focus` (each resolved once and
read in several places) and `--_min-width` (the input's minimum width, worked out from `min`, `max`
and `step` and capped at `12em`).

---

> **Changed 2026-10-17**: bordered controls carry a light shadow ring (`box-shadow`, theme step 2,
> so red when invalid), and hover draws a 1px outline in the border colour with no offset, over the
> ring's inner edge. Hover used to draw a 2px outline at a 2px offset in the focus colour. Focus is
> unchanged and sits just outside the ring.

## State hooks

| Attribute | On | When |
|---|---|---|
| `data-input-variant="normal" \| "outlined" \| "underlined"` | `.input-number-wrapper`, `.input-number-field` | Always, mirrors `input-variant` |
| `data-theme` | `.input-number-wrapper`, `.input-number-field` | Always, mirrors `theme` |
| `data-invalid` | `.input-number-wrapper`, `.input-number-field` | `field-has-error` |
| `data-has-left-slot` / `data-has-right-slot` | `.input-number-wrapper` | The `left` / `right` slot is filled |

Inner elements: `.input-number-slot` (both slot holders), `.input-number-slot-left`,
`.input-number-slot-right`, `.input-number-container`, `.input-number` (the native input),
`.input-number-label` (the Field's `InputLabel`).

> **Changed 2026-10-16**: state used to be bare classes, which collide with common consumer CSS
> (an unlayered `.error` or `.normal` rule would restyle the field). Select on the attributes
> above instead:
>
> - `.input-number-wrapper.normal` / `.underlined` → `[data-input-variant="…"]`
> - `.input-number-wrapper.has-left-slot` / `.has-right-slot` → `[data-has-left-slot]` /
>   `[data-has-right-slot]`
> - `.slot.left-slot` / `.slot.right-slot` → `.input-number-slot-left` / `.input-number-slot-right`
> - `.input-number-field.error` → `[data-invalid]`; its `.normal`/`.underlined` and `theme-*`
>   classes → `[data-input-variant]` / `[data-theme]`
>
> Also: long label, description and error copy now wraps (`overflow-wrap: anywhere` on
> `.input-number-field`), and the control's minimum width is capped at `12em` so a long `min`/`max`
> can't push it past a phone screen.

---

## Input variant

`:input-variant="'normal' | 'outlined' | 'underlined'"` (default `"normal"`) — same prop as
`InputText`. `normal` and `outlined` draw the bordered box (hover/focus outline included);
`underlined` draws a bottom border only. `InputNumberField` keeps its label above the box for
`outlined` (only the text fields float it).

> **Changed 2026-12-01**: `underlined` shows focus on the input (a focus-coloured underline and
> outline, matching `InputText`); it had none. The step buttons keep their own inset ring.

> **Changed 2026-11-23**: `outlined` used to render with no border or outline.

---

## Global theming

```css
:where(html) {
  --input-number-surface: var(--rose-09);
  --input-number-border: var(--rose-05);
}
```

Only declare the tokens you want to change — everything else keeps inheriting the shared
`--theme-input-*`/`--theme-*` tokens.

---

## Local overrides

Set the tokens above on an element you own (a page or section class, or a class added with
`:style-class-passthrough`): they inherit down into the component. Keep the block **unlayered** (no
`@layer` wrapper) so it beats the library's `@layer components`. If your own file uses
`<style scoped>`, tokens set on your element still work, but selectors that reach inside the component need
`:deep()`. Patterns and examples: `.claude/skills/component-local-style-override.md`.

### One instance

```vue
<InputNumber id="quantity" name="quantity" :min="1" :max="10" style="--input-number-border: var(--gold-04);" />
```


---

## Class passthrough

`InputNumber`'s `:style-class-passthrough` lands on the native `<input class="input-number">`.
`InputNumberField`'s lands on its root `.input-number-field` only.

> **Changed 2026-10-16**: `InputNumberField` also forwarded its passthrough classes to the inner
> input, so a class meant for the field matched two elements. If you styled the input through the
> Field's passthrough, select `.your-class .input-number` instead.
