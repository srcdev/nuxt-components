# Upgrade npm dependencies (dry run first)

## Overview

How to bump this layer's dependencies, or a consumer app's, without shipping a supply-chain risk or a
broken install. `/upgrade-packages` (in the srcdev-nuxt-components repo) runs this procedure. The
order is fixed: **age-gate → isolate → baseline → phase → verify → plan**. Nothing is applied to the
real checkout until the user has read the plan. A security fix that can't wait for the age gate has
its own shorter path: section 8 (`/upgrade-packages emergency <pkg>@<version>`).

Recorded from upgrade passes on 2026-08-19 (Vitest 4), 2026-10-22 (Nuxt 4.6 dry run, deferred),
2026-11-18 (Nuxt 4.6.4 dry run) and 2026-11-28 (patch pass).

## 1. Age gate: nothing younger than 7 days

Compromised releases are usually caught and unpublished within days, so never install a version
younger than **7 days**: not direct dependencies and not transitive ones.

- **Pick direct targets** with `node scripts/aged-versions.mjs package.json 7` (in a consumer app:
  `node node_modules/srcdev-nuxt-components/scripts/aged-versions.mjs package.json 7`). For every exact
  pin in `dependencies`, `devDependencies` and `overrides` it prints the newest version in the same
  major that is at least 7 days old, the newest new major that clears the gate, and any newer version
  it blocked.
- **Install with the gate on**: `npm install --min-release-age=7` (npm 11.x; `--before=<date>` is the
  absolute form). Given both, npm uses `--before` and silently ignores `--min-release-age`, `.npmrc`'s
  included (checked on npm 11.21, 2026-11-29). It applies to every package npm resolves, so
  transitive packages get the same floor. If a pinned direct version is too young, npm errors instead
  of picking another version: re-run `aged-versions.mjs`.
- To make the gate permanent, add `min-release-age=7` to the project's `.npmrc`. It only affects
  resolution (`npm install`, `npm update`); `npm ci` installs exactly what the lockfile says.
- A security fix younger than 7 days is the one exception, and only when the advisory is reachable
  here. Section 8 has the criteria and the procedure.
- A young package can't be let in on its own through a fresh lockfile. Lowering the gate
  (`--min-release-age=6`) or setting `--before` to its publish time also admits every other version
  published since, which on 2026-11-28 meant 16 `@inquirer/*` packages and two others beside
  `release-it`. For a routine bump, if the package clears 7 days within a day or two, test the tree
  under the looser gate but apply once it clears the normal gate. Diff the two lockfiles' versions to
  see what else got in. Section 8's targeted install keeps the lockfile and moves only the fix.
- npm 11.21+ holds back install scripts (`npm warn install-scripts`: `esbuild`, `fsevents`) until
  approved. Builds, tests and Storybook passed without them on 2026-11-28, because `esbuild`'s
  binary comes from its platform optional dependency. Don't approve them just to quiet the warning.

## 2. Isolate: a worktree in the scratchpad

```bash
git worktree add <scratchpad>/deps-dry-run -b chore/deps-dry-run-<yyyy-mm> HEAD
```

Run everything from the worktree root (tools started from a subfolder leave `.nuxt/` and
`node_modules/` strays there). Never `git stash` to compare old and new code. Never edit a consumer
repo: if the user asks for a consumer trial, copy it into the scratchpad (step 6).

## 3. Baseline

In the worktree, before changing anything:

```bash
npm ci && npm run prepare && npm run test:run
```

Record the pass counts, and run `npm run lint` too: record its error count and rules, because main may
already have lint errors and a bump can add hundreds through a plugin's defaults. Use the npm scripts, never bare `npx vitest`/`npx nuxt prepare`: they set
`SRCDEV_STANDALONE=true`, which loads modules a bare run skips.

Also capture `npm outdated` and an audit summary, and note which advisories only a specific bump
fixes (`npm audit --json`, `fixAvailable` per package).

## 4. Phases

Bump in separate phases so a failure points at one cause. Delete the lockfile and `node_modules`
before each phase's install, so the lockfile is rebuilt under the age gate rather than patched.

1. **Framework + same-major bumps**: `nuxt`, `@nuxt/schema` and every `@nuxt/*` module, Storybook
   packages together (`storybook`, `@storybook/*`, `eslint-plugin-storybook`, `@nuxtjs/storybook`),
   plus patch/minor bumps of everything else.
2. **New majors**, one family at a time: test stack (`vitest`, `@nuxt/test-utils`, `happy-dom`,
   `@vue/test-utils`), then runtime libraries (`@vueuse/core`, ...).
3. **Hold back** anything a known blocker affects (see the traps list) and say why in the plan. A
   green major can still be worth holding: if other dependencies pin the previous major (`@vueuse/core`
   15 while `@nuxt/scripts` needs `^14`), bumping a runtime dependency only adds another copy to every
   consumer's bundle. Check with `npm ls <pkg>` that it dedupes.

**Reading `npm audit`**: its `fixAvailable` often suggests a downgrade or an unrelated major (for
example `release-it@15` or `@vue/test-utils@2.4.11`). Trace each advisory to its root package and the
range that fixes it, then say whether the fix is reachable within the dependents' ranges. Report
production advisories (`--omit=dev`) separately from dev tooling ones.

Edit `package.json` with a script rather than `npm install pkg@x` one at a time, then:

```bash
rm -rf node_modules package-lock.json .nuxt
npm install --min-release-age=7
npm run prepare && npm run test:run
```

## 5. Verify each phase

All of these, not only the tests:

- `npm run test:run`: diff the failures against the baseline and walk them through the traps list
  before calling anything a regression.
- `npm run lint`
- `npm run build`: also type-checks (`typeCheck: "build"`).
- `npm run storybook:build`: the deployed demo surface.
- **One version per framework package**: `npm ls vue vue-router vite @nuxt/schema h3`. Two versions of
  one of these is the most common upgrade break.
- **Nothing moved sections**: `git diff package.json`. A runtime import must be in `dependencies`,
  because consumers don't get a layer's devDependencies. Check with
  `grep -rl "<pkg>" app modules | grep -v -E "/tests/|\.stories\."`.
- **Lockfile stubs**: a versionless optional binding crashes Linux installs (see skill
  `vercel-node-version.md`):
  `node -e "const l=require('./package-lock.json');console.log(Object.entries(l.packages).filter(([k,v])=>k&&!v.version&&!v.link).map(([k])=>k))"`
- **Two clean installs in a row** (`rm -rf node_modules package-lock.json && npm install
  --min-release-age=7`, twice) before trusting a lockfile: hoisting bugs have only shown up on the second
  pass.

## 6. Consumer impact

Don't install, build or test consumer apps during an upgrade unless the user asks for it. Some
consumers need extra resources to run their tests (a database or backend), and the user installs
each release into the consumers after publishing it, which is where consumer problems get flagged
and fixed. By default, work out the consumer steps from the layer's own diff (`nuxt`, `overrides`,
`engines`) and from the published `dependencies` of any other layer they extend
(`npm view <layer>@<version> dependencies`).

When the user does ask for a consumer trial:

1. Copy a consumer app into the scratchpad (never edit the real repo).
2. Point its `srcdev-nuxt-components` dependency at the worktree (`npm pack` the worktree and install the
   tarball, so `files` is honoured as it is for a published release).
3. Build and test the copy on its current versions first (`npm ci && npm run build`, plus its tests)
   so new warnings and failures stand out. A consumer suite that needs a database or backend fails the
   same way before and after, which only a baseline run shows.
4. Apply the consumer steps from the plan (`nuxt` bump, `overrides`, Node version), reinstall with the age
   gate, then run its tests and build. Check `npm ls nuxt vite vue-router` shows one version each.
5. Try every consumer, not just one: a consumer that also extends another layer (one that pins its own
   `vite`, `@vueuse/*` or Nuxt modules) can fail where a single-layer app passes. Check each other
   layer's published `dependencies` (`npm view <layer>@<version> dependencies`) for a Nuxt or Vite pin
   that would have to move in step.

Write the consumer steps into skill `consumer-layer-upgrade.md` as a new release section (exact
values, a snippet and a check per step), and update `new-app-scaffold.md`'s versions, `overrides`,
`engines` and config to match, in the same change as the upgrade.

What consumers must do themselves, because npm won't do it for them:

- **`overrides` don't propagate** from a dependency. Every override the layer needs, the consumer must
  copy into its own `package.json`.
- **The layer pins `nuxt` exactly**, so a consumer must bump Nuxt to the same version in the same
  change, or it gets a nested second Nuxt.
- **Node/engines bumps**: the consumer's `.nvmrc` and its deploy platform's Node version must match.

## 7. The plan

Write the plan as the deliverable: the phases with exact versions, what each phase needed fixing,
what was held back and why, the audit findings each phase closes, the consumer steps, and anything
for the release notes. Apply it only after the user agrees. The user runs git (commit, push,
release) themselves.

## 8. Emergency security fix (outside the age gate)

The age gate trades a few days' exposure to a known bug for protection from a compromised release.
When the known bug is the bigger risk, take the fix early, but let in only the fix: keep the
lockfile, move one package, and check that release by hand, since the gate isn't checking it.
Rehearsed 2026-11-29 on npm 11.21 with a direct bump and a transitive override: each moved exactly
one lockfile entry.

### When it applies

All four must hold. If any doesn't, wait for the gate and list the advisory in the next pass's plan.

1. **Severity**: high or critical, or moderate with a public exploit.
2. **Reachable**: the package ships to consumers (`npm ls <pkg> --omit=dev` finds it), or a dev tool
   feeds it untrusted input (a dev server reachable from a network, a parser of downloaded files),
   and the vulnerable code path is one we or a dependency actually call. A denial of service in
   code nothing here runs (the `release-it` → `basic-ftp` FTP listing parser, 2026-11-28) doesn't
   qualify.
3. **No workaround**: no config change, disabled feature or dropped dependency closes it while the
   fix ages.
4. **The fix is younger than 7 days.** If it's older, run a normal pass and fast-track it.

The user decides. Put the four answers in front of them before installing anything.

### 1. Identify the smallest fix

- The patched range: `npm audit --json` (each advisory's `range`, and its GHSA page for "Patched
  versions").
- The root package: `npm ls <pkg>`. If every parent pins exactly (see the traps table), the fix is an
  override, not a parent bump.
- Prefer a patch release on the line already installed. A new major is a normal pass.

### 2. Check the release before installing it

```bash
npm view <pkg>@<old> _npmUser dist.attestations scripts dependencies
npm view <pkg>@<new> _npmUser dist.attestations scripts dependencies
npm diff --diff=<pkg>@<old> --diff=<pkg>@<new> --diff-name-only
npm diff --diff=<pkg>@<old> --diff=<pkg>@<new>                # small, and reads like the fix
```

Compare the two `npm view` results. `_npmUser` should be the same publisher as before (a CI
publisher such as `GitHub Actions <npm-oidc-no-reply@github.com>` is normal if the old version had
it too). `dist.attestations` (provenance) should be present if it was before. `scripts` lists dev
scripts as well: only `preinstall`, `install`, `postinstall` and `prepare` run on install, and none
should be new. `dependencies` should gain nothing unexpected.
Also confirm the upstream repo has a matching tag or release that names the advisory. Stop and ask
the user on any surprise: a new publisher, provenance that disappeared, a new install script or
dependency, or a diff much bigger than the fix.

### 3. Install the fix alone

In a scratchpad worktree from `HEAD` (section 2), `npm ci` first so `node_modules` matches the
committed lockfile, then save a copy of the lockfile and install with `--before` one minute after
the fix's publish time. Keeping the lockfile means nothing else re-resolves. `--before` caps any new
dependency the fix brings to versions older than the fix itself. **Never delete the lockfile on
this path**: a fresh resolve is the full-tree change the gate exists to stop.

```bash
cp package-lock.json <scratchpad>/lock-before.json
B=$(npm view <pkg> time --json | node -e 'const t=JSON.parse(require("fs").readFileSync(0));console.log(new Date(new Date(t[process.argv[1]]).getTime()+60000).toISOString())' <new>)

# a direct dependency
npm install <pkg>@<new> --save-exact --before=$B

# a transitive one: add "overrides": { "<pkg>": "<new>" } to package.json, then
npm install --before=$B
```

(`npm view <pkg> time.<version>` doesn't work: the dots in the version read as a path.)

### 4. Prove only the fix moved

```bash
node -e '
const a=require(process.argv[1]).packages,b=require("./package-lock.json").packages;
for (const k of new Set([...Object.keys(a),...Object.keys(b)])) if(k&&a[k]?.version!==b[k]?.version) console.log(k,a[k]?.version,"->",b[k]?.version)' <scratchpad>/lock-before.json
```

Only the fixed package, and any dependency it newly added, may appear. Anything else means
something re-resolved: put the saved lockfile back and find out why before going on.

### 5. Verify

`npm audit signatures`, `npm audit` (the advisory is gone), `npm ls <pkg>` (one version), then
`npm run prepare`, `npm run test:run`, `npm run lint`, `npm run build`, `npm run storybook:build` and
the lockfile stub check (section 5). Skip the phases and the two clean installs, since a clean
install re-resolves the whole tree.

### 6. Record it and plan the follow-up

- The plan and the release notes name the advisory (GHSA id), the package and version, why it was
  reachable, and that it went in under the gate with the step 2 checks.
- Add a release section to skill `consumer-layer-upgrade.md` marked as a security release, with
  any override consumers must copy (they don't inherit overrides). Consumers will hit the age gate
  on the layer release itself, so point them at that skill's "Security releases" section.
- Follow-up for the next normal pass, once the fix is 7 days old: drop an emergency override if
  the parents' ranges now resolve the fixed version, and let the fresh-lockfile procedure confirm
  the whole tree.

## Known upgrade traps

Check these first when a bump breaks things.

| Symptom | Cause | Fix |
| --- | --- | --- |
| Every test file dies: `Missing field 'moduleType'` / `Plugin: builtin:replace` | Vite 7 still hoisted while Nuxt's config expects Vite 8 | `overrides.vite` to the Vite major Nuxt's `@nuxt/vite-builder` requires |
| `useRouter().afterEach` undefined, `reading 'baseURL'` in app init | Second `vue-router` hoisted (Storybook's Nuxt integration) | `overrides.vue-router` + a direct devDependency at the version `nuxt` requires |
| `defineNuxtConfig` not callable, missing Nuxt 4 types | `@nuxt/schema` 3.x hoisted by Storybook's Nuxt integration | Pin `@nuxt/schema` as a devDependency, same version as `nuxt` |
| `Cannot find package 'esbuild'` in build | `vite.build.cssMinify: "esbuild"` (lightningcss drops `backdrop-filter`) but esbuild only arrived transitively | `esbuild` as a real `dependency`: consumers inherit the config |
| `NUXT_B5025` warning on `css:` | A relative path in a layer's `css` array | `css: [resolve("./app/assets/styles/main.css")]` (the warning's `~/` fix is wrong in a layer) |
| Storybook build fails on a CSS import; a consumer's `nuxt build` fails with `Unable to resolve @import "./setup/"` | Vite 8 no longer resolves a directory `@import` to its `index.css`, in the layer or in a consumer's own `app/assets/styles/` tree | Import the file: `@import "./setup/index.css"`, at every level. Works on Vite 7 too, so consumers can change it before upgrading |
| Production bundle suddenly contains `console.*` calls; build warns `Both esbuild and oxc options were set ... { drop: [ 'console', 'debugger' ] }` | `nuxt-security`'s default `removeLoggers: true` strips loggers through `vite.esbuild.drop`, which Vite 8 (Oxc minifier) ignores. Still true in nuxt-security 2.7.0 | In the app: `security: { removeLoggers: false }` plus `vite: { build: { rolldownOptions: { output: { minify: { compress: { dropConsole: true, dropDebugger: true } } } } } }`. Don't use the `removeLoggers` object form: its plugin skips `node_modules`. Verify with `grep -roE 'console\.(log\|warn\|error\|info\|debug)\(' .output/public/_nuxt \| wc -l` |
| Dev server: `The requested module 'h3' does not provide an export named 'H3'` | A global `overrides.h3` 1.x pin also forces packages that need h3 2 (`devframe`, `@devframes/agentic` via `@nuxt/eslint` 1.17's config inspector) onto 1.x | Keep the global pin and add nested exceptions: `"devframe": { "h3": "2.0.8" }`, `"@devframes/agentic": { "h3": "2.0.8" }`. Before pinning any package globally, `npm ls <pkg>` and check every dependent's range |
| `Duplicated imports "X"` warning in `nuxt prepare`/build | Nuxt 4.6 also auto-imports type re-exports, so a store that re-exports a type from `~/types` clashes with the original | Drop the re-export |
| `TypeError: ... is not a constructor` (ResizeObserver, Image) | Vitest 4+: arrow-function mock implementations aren't constructible | `vi.fn(function () { ... })` |
| An outside-click test ignores its second click | `@vueuse/core` 14 `onClickOutside` guard reset by a real `setTimeout(0)` under fake timers | `vi.advanceTimersByTime(0)` between the clicks |
| `reading 'replace'` in `@nuxt/icon` `escapeCssSelector` | `@nuxt/icon` 2.6 reads `useAppConfig().icon.cssSelectorPrefix` at setup; a test's `useAppConfig` mock dropped the `icon` key | Merge mocks over the real config: `mockNuxtImport("useAppConfig", (original) => () => ({ ...original(), ...mock() }))`, never stub `icon: {}` |
| ~190 new `vue/html-self-closing` errors on `<slot>` | `eslint-plugin-vue` 10.12 classifies Vue built-ins (`slot`, `component`) as components, and `component: "always"` then demands `<slot />`, against the repo's `<slot></slot>` convention | Decide: pin `overrides["eslint-plugin-vue"]` to 10.11.1, or change the convention (rule `vue-no-self-closing.md`) and `eslint --fix`. Compare lint error counts with the baseline, not just pass/fail |
| App init throws in a composable unit test | `useRuntimeConfig` mock missing `app.baseURL` | Merge over `original()` the same way |
| `ts-api-utils` `reading 'Intrinsic'` | `typescript` outside `typescript-eslint`'s range (7.x is the native-compiler line) | Stay on the latest 5.x that `typescript-eslint` accepts; `vue-tsc` also needs TS's JS API |
| Tests time out under full-suite load only | Heavier environment setup after a Vitest/test-utils major | Raise `testTimeout` in `vitest.config.mts` |
| `npm install` on CI: `ERR_INVALID_ARG_TYPE` / `"from" argument` | Stale restored build cache vs a new lockfile | Redeploy without the build cache |
| Linux install: `npm error Invalid Version:` | Versionless optional-binding stub in the lockfile | Node 24 / npm 11 on the deploy platform; patch the stub if it persists |
| An advisory survives a fresh lockfile although the fixed transitive version clears the gate (`basic-ftp` 5.3.1 under `release-it` 21.1.2) | Every link in the chain is exact-pinned (`release-it` → `proxy-agent` 8.0.2 → `pac-proxy-agent` 9.1.0 → `get-uri` 8.0.1 → `basic-ftp`), so npm can't move any of them | Trace with `npm ls <pkg>` and `npm view <parent>@<v> dependencies`; bump the root package. Don't override a dev-only chain |
| Package bumped by an editor extension now under devDependencies | The tool moved sections | `git diff package.json` after every tool-driven bump |
| `@nuxt/fonts` 1.x production font URLs | Fonts served from `/_nuxt/_fonts/` instead of `/_fonts/` | Check caching/CSP rules that name `/_fonts` |
