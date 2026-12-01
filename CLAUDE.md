# Claude Development Guidelines

This document provides context and best practices for AI assistance on this Nuxt component library project.

## Project Overview

**Framework**: Nuxt 4.3.0 with TypeScript
**Testing**: Vitest 3.2.4 with @nuxt/test-utils
**Architecture**: Component library with comprehensive testing and CI/CD

## Auto-imports

Nuxt auto-imports Vue APIs and `~/composables/` in app code: `.claude/rules/consumer/vue-auto-imports.md`.

## Component Development Patterns

### Form Components

- **Naming**: `<Name>` / `<Name>Field` (`.claude/rules/component-naming.md`; backlog in `.claude/skills/component-naming.md`)
- Extend `BaseCheckboxRadioProps` interface from `~/types/forms/types.forms`
- Use `defineModel<T>()` for v-model support with proper typing
- Include `fieldHasError`, `theme`, `size`, `styleClassPassthrough` props
- Apply theme via `data-theme` attribute
- Comprehensive test coverage with `mountSuspended`

### Layout Components

- Use `useStyleClassPassthrough()` composable for styling flexibility
  - `elementClasses`: Computed reactive class string
  - `updateElementClasses(classes)`: Toggle classes on/off dynamically
  - `resetElementClasses(props.styleClassPassthrough)`: Reset to initial prop value
  - Watch prop changes and reset classes accordingly
- Dynamic slot patterns (e.g., `component-{index}-{type}`) — **default to named dynamic slots** (`v-for="(_, name) in $slots"`, consumer controls slot names). Only use indexed slots (`itemCount` prop) when the count is needed for logic beyond the slot loop itself (e.g. aria linking across two parallel loops, z-index math). See `.claude/skills/component-dynamic-slots.md` for the full decision guide and a third "prefixed slot inference" pattern.
- Leverage existing components when possible (composition over creation)
- CSS custom properties with `v-bind()` for dynamic values
- Functional base styles, allow HOC customization

### useStyleClassPassthrough Full API

```vue
<script setup lang="ts">
// Basic usage
const { elementClasses } = useStyleClassPassthrough(props.styleClassPassthrough);

// Advanced usage with dynamic class management
const { elementClasses, updateElementClasses, resetElementClasses } = useStyleClassPassthrough(
  props.styleClassPassthrough
);

// Toggle classes conditionally (e.g., based on slots or state)
updateElementClasses(["has-left-button", "has-right-button"]);

// Watch for prop changes and reset
watch(
  () => props.styleClassPassthrough,
  () => {
    resetElementClasses(props.styleClassPassthrough);
  }
);
</script>
```

## Testing Requirements

**Framework**: Vitest with `@nuxt/test-utils/runtime`
**Mount Function**: Always use `mountSuspended()` for Nuxt components
**Coverage**: Test props, slots, reactivity, accessibility, error states
**Location**: Tests in `{component-folder}/tests/` directory

```typescript
// ✅ Standard test pattern
import { describe, it, expect, vi } from "vitest";
import { mountSuspended } from "@nuxt/test-utils/runtime";
import ComponentName from "../ComponentName.vue";

describe("ComponentName", () => {
  it("mounts without error", async () => {
    const wrapper = await mountSuspended(ComponentName);
    expect(wrapper.vm).toBeTruthy();
  });
});
```

### Advanced Testing Patterns

**Component Instance Access:**

```typescript
// ✅ Proper TypeScript casting for component internals
interface ComponentInstance {
  computedProp: { value: string };
  refProp: HTMLElement | null;
}
const vm = wrapper.vm as unknown as ComponentInstance;
expect(vm.computedProp.value).toBe("expected");
```

**Fake Timers:** `test/vitest.setup.ts` installs fake timers and global stubs; see `.claude/rules/test-timers-globals.md` and `.claude/rules/consumer/explicit-vue-imports.md`.

```typescript
// ✅ Async component with image preloading
import { nextTick } from "vue";

let mockImage: { src: string; onload: (() => void) | null; onerror: (() => void) | null };

beforeEach(() => {
  mockImage = { src: "", onload: null, onerror: null };
  vi.stubGlobal("Image", vi.fn(() => mockImage));
  // ⚠️ Do NOT call vi.unstubAllGlobals() in afterEach —
  // it removes the global stubs from vitest.setup.ts ($fetch, etc.)
});

// Helper: mount then simulate first image load
async function mountAndLoad(wrapper) {
  mockImage.onload?.();
  await nextTick();             // let onMounted resume after Promise.race
  vi.advanceTimersByTime(500); // fire loading timeout, not the 7s auto-run
  await nextTick();            // let Vue update DOM
  return wrapper;
}

// onerror needs one extra tick vs onload — callback → resolve → Promise.race → await resume
mockImage.onerror?.();
await nextTick();
await nextTick(); // extra tick for onerror promise chain
vi.advanceTimersByTime(500);
await nextTick();
```

**Browser API Mocking:**

```typescript
// ✅ Mock browser APIs (ResizeObserver, IntersectionObserver, etc.)
const mockResizeObserver = vi.fn(() => ({
  observe: vi.fn(),
  unobserve: vi.fn(),
  disconnect: vi.fn(),
}));
vi.stubGlobal("ResizeObserver", mockResizeObserver);
```

**DOM Element Testing:**

```typescript
// ✅ Test CSS custom properties and DOM manipulation
const element = wrapper.find(".component");
const style = (element.element as HTMLElement).style;
expect(style.getPropertyValue("--custom-prop")).toBe("expected-value");
```

**SVG and Dynamic Content:**

```typescript
// ✅ Test dynamically generated content (SVG paths, computed styles)
const vm = wrapper.vm as unknown as ComponentInstance;
vm.width = 200; // Set reactive property
await nextTick();
expect(vm.generatedPath.length).toBeGreaterThan(0);
```

## Styling Methodology

**Architecture**: CSS custom properties with BEM-like structure
**Approach**: Functional base styles, custom design via HOC style blocks
**Theme System**: `data-theme` attributes with CSS custom property overrides
**Responsive**: CSS Grid/Flexbox with container queries where supported
**rem base**: `1rem = 10px` (`.claude/rules/consumer/css-rem-base.md`).

**Tokens**: public vs private split in `.claude/rules/css-public-private-tokens.md`; the explanation and examples are in `.claude/skills/theming-component-token-pattern.md`.

## File Organization

```text
app/
├── components/
│   ├── component-name/
│   │   ├── ComponentName.vue
│   │   └── tests/
│   │       └── ComponentName.spec.ts
├── composables/
├── types/
│   ├── components/
│   └── forms/
└── pages/
```

## TypeScript Conventions

- **Strict mode**: All components must pass TypeScript strict checks
- **Interface definitions**: Store in `~/types/{category}/` directories
- **defineModel typing**: Use union types for arrays/single values
- **Consumer-facing component types**: `.claude/rules/component-export-types.md`

### Props Pattern

`.claude/rules/consumer/vue-props-pattern.md`. Type models with unions, e.g. `defineModel<(string | number)[] | string | undefined>()`.

## Vue Template Conventions

- **Prop hyphenation**: `.claude/rules/consumer/vue-prop-hyphenation.md`
- **Self-closing elements**: `.claude/rules/consumer/vue-no-self-closing.md`
- **Linting workflow**: For ESLint auto-fixable issues after an edit, save the file and let IDE auto-fix run first. Only attempt manual corrections if issues remain.
- **Hyphenated attributes in tests**: `.claude/rules/test-hyphenated-attrs.md`

## Storybook

### Storybook is the only demo surface

`.claude/rules/no-demo-pages.md`. `app/pages/` was removed 2026-08-23 and leftover
`app/layouts/` demo shells 2026-09-13. `npm run dev` launches Storybook (`storybook dev -p 6006`);
there is no `nuxt dev` script in this repo. A consuming app may still have its own `app/pages/`.

### NuxtImg / @nuxt/image on Vercel

`@nuxt/image` auto-detects Vercel and generates `/_vercel/image?url=...` URLs. In deployed Storybook (`storybook-static/`), source images aren't present so this fails. Three changes are required together:

1. **`.storybook/main.ts`** — set `process.env.STORYBOOK = "true"` at the top of the file, and add `staticDirs: ["../public"]` inside the config.

2. **`nuxt.config.ts`** — set `image: { provider: process.env.STORYBOOK ? "none" : undefined }`. The `"none"` provider passes src through unchanged; `undefined` auto-detects (uses Vercel provider in production).

3. **`NuxtImg` tags**: numeric `width`/`height` (`.claude/rules/consumer/nuxt-img-dimensions.md`).

### Fonts

`@nuxt/fonts` is disabled in Storybook. Fonts are served instead via `.storybook/fonts.css` (imported in `.storybook/preview.ts`). Font files live in `.storybook/public/_fonts/` and are served as static assets.

| Context   | Font source |
|-----------|-------------|
| Nuxt app  | `@nuxt/fonts` (bunny CDN) |
| Storybook | `.storybook/fonts.css` + static files in `.storybook/public/_fonts/` |

See `.claude/skills/storybook-add-font.md` for the step-by-step process to add a new font (including curl script to download woff2 files from bunny CDN).

## Documentation System

**Skills**: `.claude/skills/` (start from `.claude/skills/index.md`), per-component docs in `.claude/skills/components/`
**Purpose**: AI agent integration and pattern reference
**Coverage**: Component APIs, styling systems, common tasks, best practices

## Where knowledge goes

- **`.claude/rules/*.md`**: short, imperative constraints that must always hold. One topic per
  file: the rule, a one-line why, a pointer to the skill for detail. Scope with `paths:`
  frontmatter; leave it out only for repo-wide rules. A path-scoped rule loads when a matching file
  is read, so a rule about creating new files must be repo-wide.
  Rules that also hold in an app extending the layer go in `.claude/rules/consumer/`, the only
  rules folder that ships (`package.json` `files`; `setup:claude` copies it to consumer apps). Keep
  those location-independent: name skills as "skill `x.md` (srcdev-nuxt-components)", not by
  path, and no CLAUDE.md pitfall numbers or ledger references. `consumer/srcdev-skills-location.md`
  (always on, no `paths:`) tells a consumer app where those named skills live.
- **`.claude/skills/`**: how-to, procedures, decision guides, per-component usage docs.
- **CLAUDE.md**: project overview and index, not rules.

Routing test: if it fits in one sentence and should apply every time matching files are touched
without being asked, it's a rule. If it needs explanation or examples, it's a skill. If both, write
the rule and link it to the skill. "Add a rule" always means `.claude/rules/`.

## Common Pitfalls to Avoid

Numbers are stable (code and docs cite them). Rule files are in `.claude/rules/` (or `.claude/rules/consumer/`).

1. **Manual Vue imports** → `vue-auto-imports.md`
2. **Self-closing elements** → `vue-no-self-closing.md`
3. **Missing test coverage**: Every component needs comprehensive tests
4. **Hardcoded styles**: Use CSS custom properties for flexibility
5. **PropType runtime imports**: Import as type only
6. **Missing accessibility**: Include proper ARIA attributes
7. **Inconsistent naming**: Follow established slot/prop naming patterns
8. **Incorrect type casting**: Use `as unknown as CustomType` for component instances
9. **Unmocked browser APIs**: Always mock ResizeObserver, IntersectionObserver, etc.
10. **Missing DOM element casting**: Cast to HTMLElement when accessing style properties
11. **Sass-style BEM nesting** → `css-native-nesting.md`
12. **`:src` on `<video>`** → `vue-video-source.md`
13. **`--theme-text` on dark surfaces** → `css-surface-text-pairing.md`
14. **Form components reading `--theme-*` directly** → `forms-local-tokens.md`. `InputText`/`InputSelect` fixed 2026-08-22, `AlertContent` 2026-09-27; give the rest local tokens the next time each is touched, not in one pass.
15. **`InputSelect` taller than its siblings** (active unitless `line-height`, fixed 2026-08-22) → `forms-local-tokens.md`
16. **Generic structural class names** (`DisplayDialog`, 2026-08-22; bare state classes `.small`/`.title` on `EyebrowText` (now `OverlineText`)/`HeroText`, 2026-10-19; `PageRow` variants `.full`/`.content` and grid state classes `.is-responsive`/`.multiple-cols`, 2026-10-21) → `component-class-prefix.md`
17. **Hardcoded overlay z-index** (`DisplayToast`, 2026-08-22) → `css-overlay-z-index.md`
18. **Utility class collision** (`mi-12` on carets, 2026-08-22) → `css-utility-class-collision.md`
19. **`ExpandingPanel` and WebKit** → `css-webkit-support.md`, `panel-variant-default.md`. An `@supports not selector(::details-content)` fallback was tried 2026-08-22 and didn't hold on real devices; don't reintroduce it. `ExpandingPanel` logs a dev-mode `console.warn` instead. `AccordionGroup`'s `variant` and `ContentDocs`/`ResponsiveHeader`/`NavigationItems`' `panelVariant` default to `"classic"`. Classic's content div is a sibling of `.expanding-panel-classic-details`, not nested inside it like modern's.
20. **Pass-through private token layer** (`ServicesCard`, 2026-08-23) → `css-public-private-tokens.md`. The ledger's `redundant_priv_tokens` column checks it.
21. **Undefined custom properties behind a dead colour-scheme switch** (`AnimatedSvgText`, 2026-09-07) → `css-colour-scheme.md`
22. **Animation scoped to one child element type** (`AnimatedSvgText` targeted only `svg path`, so a `<text>` rendered nothing; broadened to `svg path, svg text`). When a component's CSS targets one element type inside a slot, check it against every element shape a consumer might put there.
23. **`*/` inside a CSS comment** → `css-comment-slash.md`. It looked like a stale Storybook/Vite cache at first; cache clearing was tried and ruled out.
24. **`@nuxt/icon` CSS unlayered** (fixed 2026-09-28) → `css-icon-layer.md`
25. **`computed()` over `useSlots()`** → `vue-slots-no-computed.md`. Fixed 2026-09-27 across 10 components and 2026-09-29 in `useAriaDescribedById`.
26. **Private tokens collide on a shared root** (`DisplayAvatar`/`DisplayChip`, 2026-10-14) → `css-private-token-collision.md`. Related: `DisplayChip` masks each direct child in that child's own box, so the host must be one full-size element (`.display-avatar-surface`).
27. **`:deep()` in unscoped styles** (`PricingCard`, 2026-10-15) → `css-no-deep.md`
28. **Container-only ResizeObserver for measured layout** (`StepperList` connectors, 2026-10-15) → `measured-layout-observers.md`. ProgressTracker moving its focus card from one step to the next left the list height unchanged, so the connectors kept stale geometry.
29. **Toasts focusing themselves** (`DisplayToast`/`DisplayToastProvider`, 2026-10-16) → `a11y-no-focus-steal.md`. The ring showed on stories that auto-open on load, and the masked variant made the rectangular outline obvious.
30. **Element ids built from data** (`MultipleCheckboxes` button options, 2026-10-16) → `ids-from-useid.md`. `MultipleRadiobuttons` had the same pattern until later that day. `ExpandingPanel`/`ExpandingPanelClassic` built ids from `name` until 2026-10-20, so every panel in a shared-name group (an exclusive accordion, ResponsiveHeader's overflow groups) had the same ids.
31. **Theme-relative global colour declared on `:root`** (`--form-element-shadow-colour`, 2026-10-17) → `css-theme-relative-globals.md`. Caught before shipping: declaring it would have frozen every field's ring at the root hue, so invalid fields lost their red ring.
32. **`v-for` keyed on a repeatable data field** (`SkipLinks` `href`, `ContentDocs` `to`, 2026-10-18) → `vfor-keys-from-data.md`. Reordering a list with a shared `href` left a stale extra link in the DOM.
33. **Spaces inside a dynamic slot name** (`AccordionChat` StressTest story, 2026-10-20) → `vue-dynamic-arg-no-spaces.md`. Only failed when Storybook rendered the story; no check before that sees a template string.
34. **`calc()` on relative-colour channels in CSS** (`SparkleEffect`, 2026-10-20) → `css-relative-colour-calc.md`. A build-time PostCSS warning, not a browser problem.
35. **Menus left open after following a link** (`ResponsiveHeader` overflow and dropdowns, `DeepExpandingMenu` panels, 2026-10-24) → `menu-close-on-link.md`. Only `#anchor` links closed them; route links relied on navigation, which a layout-level header survives. `ActionMenu`, `SelectMenu` and `DeepExpandingMenuClassic` already closed.
36. **Last dropdown squeezed and never right-aligned** (`ResponsiveHeader`, 2026-10-25) → `css-structural-selectors.md`, `css-absolute-panel-width.md`. The right-align rule's `:last-child` never matched (indicator divs follow the lists), and an auto-width panel near the edge shrank to one word per line. Both shipped through the 2026-10-24 whole-component review: neither the reviewer nor the follow-up fix checked the selector against the template, and no story had a dropdown in that position until the user added one.
37. **Descendant positional selector caught a slotted button** (`ServiceDetail` sidebar `book-cta`, 2026-10-26) → `css-structural-selectors.md`. Row label/value were `span:first-child`/`span:last-child` descendants; `InputButton`'s single text span in the CTA row matched both.
38. **Open overlay outliving its trigger** (`ResponsiveHeader` overflow + `overflowBackdrop`, 2026-10-26) → `menu-close-on-link.md`. Once every item fit, the burger hid but the menu stayed open, which a page backdrop made visible.
39. **Hover lift on the hovered element** (`ServicesCard`, 2026-11-24) → `css-hover-transform-hit-area.md`. A pointer near the bottom edge made the card jitter; the fix moved every visual onto an inner surface.
40. **Watching a prop's identity instead of its content** (`ResponsiveHeader` `responsiveNavLinks`, 2026-11-24) → `nav-data-per-locale.md`. A consumer `computed()` calling `localePath()` (which reads the route) handed the header a new, equal object on every navigation; the deep watcher reset every item to hidden and re-measured, so the nav blinked on each route change. Compare a serialised copy before resetting measured state.
41. **Icon-side padding not derived from the block inset** (`DisplayPill`, `InputButton`, 2026-11-29) → `css-icon-edge-inset.md`. A fixed ratio put pill icons about 1.4px off the centre of the rounded end and made icon-only pills oval; InputButton used the text-side padding, so icons sat 0.6rem inboard. Found by checking against a published pill-geometry write-up, not by any test.
42. **Oversized SVG rect radius** (`PendingEffect` on pills, 2026-11-29) → `css-svg-rect-radius.md`. `rx: 100vw` drew elliptical ends because SVG clamps each axis separately; icon-only buttons hid it by being square.
43. **Cascade layer order set by inlined component CSS** (all components under Nuxt, 2026-12-01) → `css-layer-order-head.md`. Nuxt inlines `@layer components` styles into `<head>` before the entry stylesheet with the order statement, so `components` became the lowest layer and `reset`/`theming` beat component rules; `reset`'s `box-sizing: border-box` collapsed outlined fields to ~35px. Storybook never showed it. The order statement is now the first `<head>` tag.

## Development Workflow

The full definition of done is `.claude/skills/component-compliance-checklist.md`. Use `/new-component` to build a new component against it, and `/migrate-component` to bring an existing one up to it. `/review-component` has a fresh subagent review a whole component and its supporting cast for logic gaps the checklist can't see; dates go in `.claude/component-ledger/reviews.json`. The steps below are the short version.

1. **Plan**: Check existing patterns in `.claude/skills/`
2. **Create**: Follow established component patterns
3. **Style**: Functional base styles with CSS custom properties
4. **Test**: Comprehensive test suite with `mountSuspended`
5. **Snippet**: `.vscode/srcdev-component-{name}.code-snippets`
6. **Skill**: `.claude/skills/components/<component-name>.md`. Steps 5 and 6 are required for every new or changed component (`.claude/rules/component-definition-of-done.md`)
7. **Verify**: Ensure TypeScript strict mode compliance

At the end of a long session, run `/retro`: it checks every consumer-facing doc (CONSUMER-STYLING.md, skill doc, snippet, index, story text) against the code changed since the last release, fixes what's stale, then records learnings in skills, rules and memory. After fixes that came from testing in a consumer app and already went out, run `/retro vX.Y.Z` with the version before them, so it also records why the layer missed each one and what consumers must change on upgrade.

## CI/CD

- **GitHub Actions**: Automated testing on Node 20/22
- **Type Checking**: TypeScript strict mode validation
- **Test Suite**: All tests must pass before merge
- **Badge Status**: Green badges indicate healthy codebase

---

**Remember**: This is a production-ready component library. Maintain high standards for code quality, testing, and documentation.
