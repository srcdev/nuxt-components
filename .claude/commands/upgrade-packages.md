---
description: Dry-run a dependency upgrade in an isolated worktree (7-day age gate), then present a phased plan; applies nothing until approved. `emergency <pkg>@<version>` for a security fix that can't wait for the gate
---

Run a dependency upgrade dry run for this repo by following `.claude/skills/dependencies-upgrade.md`
exactly. Read the whole skill first, including its traps table.

Arguments (optional): `$ARGUMENTS`. A minimum release age in days (default `7`), `apply` to
carry out a plan the user has already approved in this conversation, or `emergency <pkg>@<version>`
for a security fix younger than the gate (skill section 8).

## Dry run (default)

1. Read the memory notes about earlier upgrade passes (Nuxt dry runs, Vitest 4, cross-project
   upgrade learnings) and reuse what still applies. Check every recorded version again; don't
   trust old numbers.
2. Run `node scripts/aged-versions.mjs package.json <days>` from the repo root, plus `npm outdated` and
   an `npm audit --json` summary that maps each advisory to the bump that fixes it.
3. Create the scratchpad worktree, take the baseline, then run each phase from the skill: fresh
   install with `--min-release-age=<days>`, then tests, lint, build, Storybook build, the
   duplicate-version check, the section check, the lockfile stub check, and two consecutive clean
   installs for the final phase.
4. When something breaks, check the traps table first. Fix it in the worktree when the fix is clear
   (spec mocks, config, overrides) and record it in the plan. A new trap goes into the skill's table
   in the same pass.
5. Write the consumer steps (skill section 6) from the layer's diff when the bump changes `nuxt`,
   `overrides` or `engines`. Don't install, build or test consumer apps unless the user asks: they
   install each release into consumers themselves after publishing.
6. Present the plan: versions per phase, fixes needed, what's held back and why, the audit findings
   closed, the consumer steps, and release-note items. Offer to publish it as a page if it's long.
   Keep the worktree so the user can inspect it, and say where it is.

## Apply (`apply`, only after the user has approved the plan)

Re-run `node scripts/aged-versions.mjs package.json <days>` first. Apply only the approved versions: a
version that cleared the gate since the dry run was never tested, so list it for the next pass rather
than adding it. Recreate the planned edits on the user's checkout (`package.json`, config, spec fixes, docs), add
the consumer steps as a release section in `.claude/skills/consumer-layer-upgrade.md`, bring
`.claude/skills/new-app-scaffold.md` up to date, then run
`rm -rf node_modules package-lock.json && npm install --min-release-age=<days>` twice, then
`npm run prepare`, `npm run test:run`, `npm run lint`, `npm run build` and `npm run storybook:build`.
Report the results. Don't commit, push or release: the user runs git themselves. Remove the dry-run
worktree and its branch only once the user says they're done with it.

## Emergency (`emergency <pkg>@<version>`)

Follow skill section 8 exactly. Never delete the lockfile on this path.

1. Run `npm audit --json`, `npm ls <pkg>` and `npm ls <pkg> --omit=dev`, then answer the four
   "When it applies" questions with evidence: severity, reachable (what calls the vulnerable code),
   no workaround, fix younger than 7 days. If any answer is no, say so, recommend waiting for the
   gate, and stop.
2. Run the step 2 release checks (`npm view` old against new, `npm diff`, upstream tag) and report
   them. Stop and ask on any surprise.
3. In a scratchpad worktree from `HEAD`: `npm ci`, save the lockfile, install the fix alone with
   `--before` (direct: `npm install <pkg>@<version> --save-exact`; transitive: an exact override),
   prove with the lockfile diff that only the fix moved, then run the step 5 checks.
4. Present the emergency plan: the advisory (GHSA id), the four answers, the release checks, the
   lockfile diff, the check results, the consumer release section (marked security release, with
   any override to copy), the release-note line, and the follow-up for the next normal pass.

`apply` after an emergency plan: recreate only the planned `package.json` edit on the user's
checkout and keep its lockfile. Run `npm ci`, the same `--before` install and the lockfile diff, add
the consumer release section to `.claude/skills/consumer-layer-upgrade.md`, then run `npm audit`,
`npm audit signatures`, `npm run prepare`, `npm run test:run`, `npm run lint`, `npm run build` and
`npm run storybook:build`. No clean installs. Record the follow-up in private memory.

Never name a consumer app in anything this command writes to the repo.
