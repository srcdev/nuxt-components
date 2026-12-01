# Icon geometry: concentric insets, optical gaps, nested radii, vertical centring

## Overview

How to space an icon at the edge of a control (button, pill, badge, text field) so it reads as
centred, and how to keep nested rounded shapes concentric. Adopted 2026-11-29 across `DisplayPill`,
`InputButton`, `InputText` and `PendingEffect`; each component's `PillGeometry`, `IconGeometry` or
`Icon slot geometry` story is the visual reference (a dashed circle or cell shows the inset).

Three rules, all **derived from existing tokens, never hardcoded**, so they survive a consumer
changing icon size, font size, padding or height.

## 1. Concentric icon inset

An icon at a control's edge sits as far from the side as from the top and bottom. On a pill that
puts it at the centre of the rounded end; on a square-cornered control it still reads as balanced.

```
icon-side padding-inline = padding-block + (content height − icon size) / 2
```

where content height is the tallest thing on the line (the label's line box, the control's
min-height, or the icon itself). In CSS:

```css
/* DisplayPill: line-height 1, so the label's line box is 1em */
--_padding-inline-icon: var(
  --display-pill-padding-inline-icon,
  calc(var(--_padding-block) + (max(1em, var(--_icon-size)) - var(--_icon-size)) / 2)
);

/* InputButton: content is the tallest of min-height, the label line box and the icon */
--_input-button-icon-edge: var(
  --input-button-icon-edge,
  calc(
    var(--button-padding-block) +
      (max(var(--button-min-height), var(--_input-button-line-box), var(--input-icon-size)) - var(--input-icon-size)) / 2
  )
);
```

Apply it only on the side that holds the icon (`data-icon-position`, or
`:has(> [data-slot="left"])`), never to icon-only or label-only controls. An icon-only pill with
this inset on both sides is a circle.

When the icon's size isn't known to the component (InputText's slots take any content), make the
slot a **square cell as wide as the control is tall** and centre the icon in it. The inset then
follows from the geometry at any icon size: `min-inline-size: var(--input-min-height)` on the
cell, with negative margins taking up the surrounding padding.

"Icons carry their own whitespace" is not a reason for a different inline inset: an icon's built-in
whitespace is symmetric, so it doesn't move the icon's centre.

## 2. Optical gap between icon and label

The gap between icon and label should look like the space between the label and the far edge. A
label's line box has half-leading above its capital letters, so the visible space is smaller than
the padding:

```
gap = max(padding-block, text-side padding − (line height − cap height) / 2)
```

```css
gap: var(--display-pill-gap, max(var(--_padding-block), var(--_padding-inline) - 0.15em));

@supports (width: 1cap) {
  gap: var(--display-pill-gap, max(var(--_padding-block), var(--_padding-inline) - (1em - 1cap) / 2));
}
```

`cap` isn't in Safari before 17.2. A declaration with `var()` is never dropped at parse time (an
unsupported unit makes it invalid at computed time, which falls back to `normal`, i.e. no gap), so
gate the `cap` version behind `@supports` and give an `em` approximation first. Cap height is
about `0.7em` in most UI fonts. Where the label's font differs from the element doing the gap
(InputButton's text span has its own font size), compute from tokens instead:
`(font-size × line-height − 0.7 × font-size) / 2`.

Text fields are the exception: they're read left to right with a cursor, so keep their looser
inset and don't tighten the icon-to-text gap to this formula.

## 3. Nested radii

A rounded shape drawn outside or inside another must keep the same centre for its corners:

```
outer radius = inner radius + gap between them
```

`PendingEffect`'s line sits half of `--pending-effect-offset` outside the button, so its default
radius is `calc(var(--button-border-radius) + var(--_offset) / 2)`.

For a fully round shape in **SVG**, don't reuse the CSS `100vw` trick. SVG clamps `rx` to half
the width and `ry` to half the height separately, so `rx: 100vw` on a wide rect gives elliptical
ends. Set `ry` to exactly half the rect's height (`ry` percentages resolve against the SVG
viewport's height) and `rx: auto` so it copies `ry`:

```css
--_round-radius: calc(50% - (var(--_container-offset) - var(--_offset)) / 2);
rx: auto;
ry: var(--pending-effect-border-radius-pill, var(--_round-radius));
```

## 4. Vertical centring on the label

`align-items: center` centres an icon on the label's line box, not on its letters. Whether that
looks centred depends on the font: the line box holds the font's ascent above the capitals and its
descent below the baseline, and only when those two are about equal does the line-box centre match
the capitals' centre. Poppins (Storybook's font) is close to balanced, so the problem never shows
there. Many display and serif fonts have a much taller ascent, which puts the icon visibly high.

Wrap the label in its own element and trim it to the capitals beside an icon:

```css
.main-navigation-link.has-icon .main-navigation-link-label {
  text-box: trim-both cap alphabetic;
}
```

`text-box` changes only the element's block size, so inline-size measurement (overflow
detection, wrapping) is unaffected. Scope it to labels that sit beside an icon: icon-less items
keep their full line box and height. It needs Safari 18.2 or Chrome 133; elsewhere (Firefox,
Safari 16/17) the declaration is ignored and alignment falls back to the line box, so it's a
progressive improvement, not load-bearing. Shipped in `ResponsiveHeader` (2026-11-30); found in a
consumer app with a tall-ascent font.

To show it in a story, reuse Poppins with exaggerated metrics instead of adding a font:

```css
@font-face {
  font-family: "Story Tall Ascent";
  src: url("/_fonts/poppins/Poppins-Regular.ttf") format("truetype");
  ascent-override: 130%;
  descent-override: 15%;
}
```

`ResponsiveHeader`'s "Icons With A Tall-Ascent Font" story sets this side by side with plain
Poppins. Components not yet trimmed this way that put an icon beside a text label: `InputButton`,
`DisplayPill`, `NavigationItems`. Each needs its own check (a trimmed label changes a button's
height unless its block padding compensates), so apply it when a consumer font shows the drift.

## Checking it

Add a geometry story with a story-only overlay: a dashed circle on the icon wrapper, inset by the
resolved icon-side padding (read the private token in the story's `<component is="style">`). When
the inset is right, the circle touches the top, bottom and side, and traces a pill's end. Include a
row pinning the old values for comparison. jsdom/happy-dom can't measure layout, so specs only
check the markup the selectors rely on (see `testing-add-unit-test.md`, "happy-dom and `:has()`").
