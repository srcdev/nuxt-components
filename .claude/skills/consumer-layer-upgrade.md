# Upgrade the srcdev-nuxt-components layer in a consumer app

## Overview

What a consumer app has to change when it bumps `srcdev-nuxt-components`. Start with **Every
upgrade**, then work through the release sections from the version you're on up to the one you're
moving to. Each step ends with a check you can run.

Skill `dependencies-upgrade.md` (srcdev-nuxt-components) is the full procedure for a dependency
bump: age gate, baseline, phases, and a table of known upgrade traps. This page is the app-side
checklist.

## Every upgrade

1. **Pin the layer exactly** (`"srcdev-nuxt-components": "x.y.z"`, no `^`).
2. **Match the layer's `nuxt` version exactly.** The layer pins `nuxt`. If the app's own `nuxt`
   differs, npm installs a nested second Nuxt.
3. **Copy the layer's `overrides` block exactly.** npm ignores `overrides` declared by a dependency,
   so the layer's pins only apply if the app repeats them:

   ```bash
   node -e "const p=require('./node_modules/srcdev-nuxt-components/package.json');console.log(JSON.stringify({nuxt:p.dependencies.nuxt,engines:p.engines,overrides:p.overrides},null,2))"
   ```

   Run it after installing the new layer version, then copy `overrides` into the app's
   `package.json` (merge with any of the app's own) and set `nuxt` and `engines.node` to match.
4. **Install with the age gate**, from a fresh lockfile:

   ```bash
   rm -rf node_modules package-lock.json .nuxt .output
   npm install --min-release-age=7
   ```

   `--min-release-age=7` (npm 11.13+) only installs versions published at least 7 days ago,
   transitive ones included. Add `min-release-age=7` to the app's `.npmrc` to make it permanent.
5. **Refresh the layer's copies**: snippets and Claude skills/rules (rule `layer-setup-copies.md`).
6. **Check**: `npm ls nuxt vite vue-router` prints one version of each, and `npm run build` passes.

## Security releases (outside the age gate)

Some layer releases ship an urgent security fix (skill `dependencies-upgrade.md`
(srcdev-nuxt-components), section 8). Their release section below is marked **security release**.
The layer release itself is younger than 7 days, so `npm install --min-release-age=7` (or
`min-release-age` in `.npmrc`) refuses it. Install it without re-resolving the rest of the app:

1. **Keep the lockfile.** Don't delete `package-lock.json` or `node_modules`; a fresh resolve would
   pull in every young version the gate normally holds back. Start from a clean install of what's
   committed (`npm ci`), then save a copy of the lockfile:

   ```bash
   npm ci
   cp package-lock.json /tmp/lock-before.json
   ```

2. **Edit `package.json`**: set `srcdev-nuxt-components` to the release's exact version, and copy
   any override the release section lists. `nuxt` and the rest of `overrides` only change if that
   section says so.

3. **Install with `--before` one minute after the layer release was published.** That lets in the
   layer and the fix it brings, and nothing published after them. `--before` takes precedence over
   `--min-release-age` and `.npmrc`, so there's nothing to switch off:

   ```bash
   B=$(npm view srcdev-nuxt-components time --json | node -e 'const t=JSON.parse(require("fs").readFileSync(0));console.log(new Date(new Date(t[process.argv[1]]).getTime()+60000).toISOString())' <version>)
   npm install --before=$B
   ```

4. **Check only the layer and the fix moved**:

   ```bash
   node -e '
   const a=require("/tmp/lock-before.json").packages,b=require("./package-lock.json").packages;
   for (const k of new Set([...Object.keys(a),...Object.keys(b)])) if(k&&a[k]?.version!==b[k]?.version) console.log(k,a[k]?.version,"->",b[k]?.version)'
   ```

   Expect `srcdev-nuxt-components`, the package the release section names, and anything those newly
   depend on. If anything else moved, restore the saved lockfile (`cp /tmp/lock-before.json
   package-lock.json && npm ci`) and look into it before going on.

5. **Verify**: `npm audit` no longer lists the advisory, `npm ls nuxt vite vue-router` prints one
   version of each, and the app's tests and `npm run build` pass. Then refresh the layer's copies
   (Every upgrade, step 5).

The next ordinary layer upgrade goes back to the fresh-lockfile install in Every upgrade, step 4.

## Upgrading to the layer-order release (from 10.1.2 or earlier)

Nothing to change in the app, but **expect visual differences**: component styles now win where
they always should have.

What was wrong: cascade layer priority is fixed by the first `@layer` the browser meets, not by the
order statement at the top of the layer's `setup/index.css`. Nuxt inlines component styles
(`@layer components`) into `<head>` ahead of the entry stylesheet carrying that statement (Vite's
dev `<style>` tags can land first too). So under Nuxt, in dev and production, `components` was the
lowest layer, and `reset`, `theming`, `typography` and the rest beat component rules wherever they
set the same property. Storybook doesn't render through Nuxt, so it never showed this. The visible
case: `reset`'s `box-sizing: border-box` beat `InputText`'s `all: unset`, collapsing `outlined`
fields to about 35px with the label and value sitting low.

The layer now emits its order statement as the first `<head>` tag (`app.head.style`, key
`srcdev-layer-order`, read from `setup/index.css`).

1. **Remove any app-side workaround**: a `srcdev-layer-order` entry in the app's
   `app.head.style`. It's harmless if left (same key, so it dedupes), but it can drift from the
   layer's order.
2. **Remove any `.input-textarea::placeholder` line-height override.** The same release fixes the
   textarea placeholder sitting about 7px above the line typed text uses (it had
   `line-height: 1`, which in a multi-line textarea pins it to the top of the first line, under
   the `outlined` pill). It's now the textarea's own line height.
   Likewise remove any app-side focus ring for `underlined` textareas or number inputs: both now
   show focus like `InputText` (they had none).
3. **Look for app CSS that compensated** for component styles losing, such as extra
   specificity or `!important` on layer component classes, and remove what's no longer needed.
4. **Check**: in the served page's `<head>`, the first `<style>` is
   `@layer reset, colours, ..., consumer;`. In the console,
   `getComputedStyle(document.querySelector(".input-text")).boxSizing` on any text field prints
   `content-box`. Then compare the site with Storybook: buttons, form fields and cards.

## Upgrading to the vue-router 5.5.1 release (from 9.9.12 or earlier)

Patch dependency bumps only. Nuxt stays at 4.6.4 and Node at `>=24.15.0`. The one app-side change
is the `vue-router` override:

```json
"overrides": {
  "vue-router": "5.5.1"
}
```

Change that one value and leave the rest of the block as it is (the full block is in "Every
upgrade", step 3). Then reinstall from a fresh lockfile with the age gate.

A build may now log `[NDT_DEP_0005] addCustomTab is deprecated`. It comes from `@nuxt/icon` and
`@nuxt/scripts` calling a deprecated `@nuxt/devtools-kit` API. It's harmless, and there's nothing to
change in the app.

Check: `npm ls vue-router` prints `5.5.1` only, and `npm run build` passes.

## Upgrading to the OverlineText release (from 9.9.6 or earlier)

Breaking. `EyebrowText` is now `OverlineText`, and every "eyebrow" name in the layer's public API
became "overline". There are no aliases, so the old names stop working (an unknown component
renders as an empty element with no error). Usage is unchanged: same props (`textContent`,
`fontSize`, `tag`, `styleClassPassthrough`), same defaults.

| Old | New |
|-----|-----|
| `<EyebrowText>` / `<eyebrow-text>` | `<OverlineText>` / `<overline-text>` |
| `.eyebrow-text` (root class) | `.overline-text` |
| `--eyebrow-text-*` (`bg-img`, `font-family`, `font-style`, `font-weight`, `letter-spacing`, `large`, `medium`, `small`) | `--overline-text-*` |
| `--colour-text-eyebrow` (global theme token) | `--colour-text-overline` |
| `ProfileSection` slot `#eyebrowText` | `#overlineText` |
| `--profile-section-picture-header-eyebrow-colour` | `--profile-section-picture-header-overline-colour` |
| `ServicesCard` / `ServicesCardGrid` prop `eyebrowConfig` (`:eyebrow-config`) | `overlineConfig` (`:overline-config`) |
| type `ServicesCardEyebrowConfig` | `ServicesCardOverlineConfig` |
| `--services-card-eyebrow-padding-block` | `--services-card-overline-padding-block` |
| `--services-card-image-details-eyebrow-colour` / `-padding-block` / `-padding-inline` | `--services-card-image-details-overline-*` |
| `--service-detail-hero-eyebrow-line-clamp` | `--service-detail-hero-overline-line-clamp` |

### 1. Rename the layer's identifiers

Run from the app root. It only matches the layer's names, so the app's own uses of the word (a
local `eyebrowText` variable, an i18n `eyebrow` key) are left alone:

```bash
grep -rlE --null 'EyebrowText|eyebrow-text|eyebrowText|eyebrowConfig|eyebrow-config|colour-text-eyebrow|-eyebrow-' app \
  | xargs -0 perl -pi -e '
      s/\bEyebrowText\b/OverlineText/g;
      s/(?<![\w-])eyebrow-text\b/overline-text/g;
      s/--eyebrow-text-/--overline-text-/g;
      s/--colour-text-eyebrow\b/--colour-text-overline/g;
      s/(#|v-slot:)eyebrowText\b/${1}overlineText/g;
      s/\beyebrowConfig\b/overlineConfig/g;
      s/\beyebrow-config\b/overline-config/g;
      s/(--(?:services-card|services-card-image-details|profile-section-picture-header|service-detail-hero)-)eyebrow-/${1}overline-/g;
    '
```

If the app keeps components, styles or types outside `app/` (a `layers/` folder, root
`components/`), run it on those folders too. Renaming the app's own `eyebrow` variables and i18n
keys is optional.

### 2. Delete the old snippet file

`copy-snippets.mjs` adds the new `srcdev-component-overline-text.code-snippets` but never deletes,
so remove the stale one:

```bash
rm -f .vscode/srcdev-component-eyebrow-text.code-snippets
```

(`npm run setup:claude` replaces the whole skills folder, so the old `eyebrow-text.md` skill doc
goes on its own.)

### 3. Check

```bash
grep -rnE 'EyebrowText|eyebrow-text|#eyebrowText|eyebrowConfig|eyebrow-config|colour-text-eyebrow|(services-card|image-details|picture-header|hero)-eyebrow' app
```

It should print nothing. A plain `grep -rni eyebrow app` may still list the app's own names, which
is fine. Then `npm run build` (or the typecheck, if the app uses `ServicesCardOverlineConfig`) and
look at each page that showed an overline: it should still be uppercase with the gradient (or the
app's colour override).

Full component docs: skill `components/overline-text.md` (srcdev-nuxt-components).

## Upgrading to 9.9.5 (from 9.9.4 or earlier)

The layer now sets zod to `jitless` in a client plugin, so zod's `eval` probe no longer reports a
CSP violation under a strict CSP (skill `composable-zod-validation.md`, "Strict CSP"). Nothing to
change in the app. If the app added its own `config({ jitless: true })` plugin for this, delete it.

Check: `grep -rn "jitless" app` finds nothing left in the app (unless it deliberately sets
`jitless: false`).

## Upgrading to the Nuxt 4.6 release (from 9.8.0 or earlier)

The layer moves from Nuxt 4.4.8 to 4.6.4, which brings Vite 8 (Rolldown/Oxc). Steps 4 and 5 also
work on the old version, so they can land before the bump.

### 1. Bump the layer and Nuxt together

`nuxt` → `4.6.4` in the same change as the layer bump.

### 2. Add the overrides

```json
"overrides": {
  "vite": "8.3.8",
  "vue-router": "5.5.0",
  "h3": "1.15.11",
  "eslint-plugin-vue": "10.11.1",
  "devframe": { "h3": "2.0.8" },
  "@devframes/agentic": { "h3": "2.0.8" }
}
```

`eslint-plugin-vue` 10.12 counts `<slot>` as a component, so with the layer's
`vue/html-self-closing` setting (`normal: "never"`, `component: "always"`) every `<slot></slot>`
becomes a lint error. The pin keeps the `<slot></slot>` convention (rule `vue-no-self-closing.md`).

The `h3` pin is for Nitro and the Nuxt modules, which are all on h3 1.x. `devframe` and
`@devframes/agentic` (from `@nuxt/eslint` → `@eslint/config-inspector`) need h3 2, so they get a
nested exception. Without it the dev server fails with `The requested module 'h3' does not provide
an export named 'H3'`. Check: `npm ls h3` shows 2.0.8 only under those two packages.

### 3. Node 24.15 or later

```json
"engines": { "node": ">=24.15.0" }
```

`.nvmrc` stays `24`, which resolves to the latest 24.x (skill `vercel-node-version.md`). Check the
local version with `node -v`.

### 4. Import CSS folders by their `index.css`

Vite 8 can't resolve a directory `@import`, so the build fails with
`Unable to resolve @import "./setup/"`. Change every one, at every level:

```css
/* before */
@import "./setup/";
/* after */
@import "./setup/index.css";
```

Find them all:

```bash
grep -rnE '@import "[^"]*/"' app
```

Check: that command prints nothing. The full layout is in skill `consumer-styles-structure.md`.

### 5. Point the app's own `css` entry at `~/`

```ts
css: ["srcdev-nuxt-components/app/assets/styles/main.css", "~/assets/styles/main.css"],
```

A relative `./app/assets/styles/main.css` now logs `NUXT_B5025` (css entries resolve as module
ids). Check: the build log has no `NUXT_B5025` line.

### 6. Keep `console` calls out of production (apps using `nuxt-security`)

`nuxt-security`'s default `removeLoggers: true` strips `console`/`debugger` through
`vite.esbuild.drop`, which Vite 8 ignores. The only sign is a build warning (`Both esbuild and oxc
options were set ...`), and production bundles start shipping `console` calls. This is still the
case in nuxt-security 2.7.0. Move the job to Vite 8's minifier:

```ts
security: {
  removeLoggers: false,
  // ...headers etc.
},
vite: {
  build: {
    rolldownOptions: { output: { minify: { compress: { dropConsole: true, dropDebugger: true } } } },
  },
},
```

Don't use the object form of `removeLoggers`: its plugin skips `node_modules`, so the layer's own
calls would stay.

Check after `npm run build`:

```bash
grep -roE 'console\.(log|warn|error|info|debug)\(' .output/public/_nuxt | wc -l
```

It should print `0`.

### 7. Fonts are served from `/_nuxt/_fonts/`

`@nuxt/fonts` 1.x writes font files to `/_nuxt/_fonts/` and ignores `fonts.assets.prefix`, so remove
that setting. Update anything that names `/_fonts`: cache headers, CSP rules, `vercel.json` routes,
preload links.

Check: `grep -rn "_fonts" nuxt.config.ts vercel.json public 2>/dev/null` has no `/_fonts` paths
left, and after `npm run build` the font files are under `.output/public/_nuxt/_fonts/`
(`find .output/public -name "*.woff2" | head -3`). The built CSS points at them with relative
`url(./_fonts/...)`, which resolves to `/_nuxt/_fonts/`.

### 8. Verify

```bash
npm ls nuxt vite vue-router   # one version each
npm run build                 # passes; no NUXT_B5025 or esbuild/oxc warning
```

Then load the site and check the fonts, the theme colours from the app's own `setup/` CSS, and
any `backdrop-filter` (glass/blur) effects.
