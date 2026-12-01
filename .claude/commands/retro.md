---
description: End-of-session retro — bring every consumer-facing doc in line with the code changed since the last release (or a given version), then record learnings, including fixes that came from testing in a consumer app
argument-hint: "[vX.Y.Z | N releases]  (default: since the newest release)"
---

Run at the end of a long session (or any time) to answer "are the docs up to date?" without being
asked twice. The main job is part 1: every consumer-facing doc matches the code. Part 2 captures
anything worth keeping from the session. Don't stage, commit or push.

## 0. Work out the scope

Scope comes from git, not from memory of the conversation, so it also works after a context reset.

With no argument, the range starts at the newest release commit. With an argument, it starts
earlier, so fixes that already went out in quick releases are still covered:

- `vX.Y.Z`: start at that version's release commit
  (`git log --grep="^chore(release): release vX.Y.Z$" -1 --format=%H`);
- `N releases`: start N release commits back (`git log --grep='^chore(release)' --format=%H | sed -n "$((N+1))p"`).

If the newest commit is a release commit and there's no argument and nothing uncommitted, the
range is empty. Don't report "nothing to do": say so and ask which version to start from, because
this usually means the work was released before the retro ran.

```bash
last=$(git log --grep='^chore(release)' -1 --format=%H)   # or the start commit from the argument
git log --oneline "$last"..HEAD                       # committed since the last release
git status --short                                     # uncommitted, including untracked
git diff --name-only "$last" -- app/ .claude/ .vscode/ # every file touched in that range
```

Group the touched files by component folder (`app/components/<tier>/<family>/`). Shared files count
too: a change to `app/types/components/`, `app/composables/`, `app/utils/` or a global style file
puts every component that uses it in scope. Say in one line which components are in scope before
starting.

## 1. Consumer-facing docs (fix directly)

"Consumer-facing" means what a developer or AI agent using the layer reads: each component's
`CONSUMER-STYLING.md`, its skill doc in `.claude/skills/components/`, its VS Code snippet in
`.vscode/`, `.claude/skills/index.md`, and the docs text inside its stories. For every component in
scope, read the `.vue` file(s) as they are now and check each doc against them. Fix what's wrong in
place; this part doesn't need approval.

**Tokens** (`CONSUMER-STYLING.md`). List the public tokens actually declared and the ones documented,
and compare:

```bash
f=app/components/<tier>/<family>/<Name>.vue; d=$(dirname "$f")/CONSUMER-STYLING.md
grep -oE -- '--[a-z][a-z0-9-]*' "$f" | sort -u > /tmp/retro-code   # any public --name, read or set (a var( can span lines)
grep -oE '`--[a-z][a-z0-9-]*`' "$d" | tr -d '`' | sort -u > /tmp/retro-doc
comm -23 /tmp/retro-code /tmp/retro-doc   # in code, not documented
comm -13 /tmp/retro-code /tmp/retro-doc   # documented, gone from code
```

Read the result with judgement. Tokens owned by another component (`--overline-text-*`), global
theme tokens (`--theme-*`, `--colour-*`) and tokens documented as a scale shorthand
(`-xs` / `-s` / `-md`) show up as false positives. Then check by eye:

- each default in the doc matches the fallback in the code;
- the private `--_` token list matches the code;
- state hooks (`data-*` attributes, inner class names) match the template;
- every behaviour change has a dated `> Changed YYYY-MM-DD` note saying what a consumer must change;
- the fixed layout from compliance checklist item 4 still holds (`## Local overrides` present,
  sections in order, adjacent changelog blockquotes merged with a `>` line so markdownlint's
  MD028 stays quiet).

**Props, slots, emits, models** (skill doc and snippet). Compare the `interface Props`,
`withDefaults` defaults, named and dynamic slots, slot props, `defineEmits` and `defineModel` with
the skill doc's tables and examples. Check that the snippet uses only props and slots that exist,
in hyphenated template form, and covers any new variant worth a snippet.

**Stale references.** Grep the whole repo for every prop, token, class, slot, story name or file
that was removed or renamed in the range:

```bash
grep -rn "<old name>" app .claude .vscode --include='*.md' --include='*.ts' --include='*.vue' --include='*.code-snippets'
```

Look in other components' docs too (a parent that renders this one, a sibling that links to it).

**Stories as docs.** Story descriptions and in-canvas notes must describe what the story actually
does now: prop names, token names, story names they link to. Components used in a story template
must be registered in `components: {}` (`storybook-add-story.md`).

**Index.** Every component in scope has a one-line entry in `.claude/skills/index.md` that still
describes it.

**Public text rules.** In anything that ships with the package (docs, stories, snippets, comments):
no consumer app, client name, town or domain (sample copy uses placeholders like "Alex Morgan" /
"Northtown"), and no em dashes in visitor-facing default copy (developer docs are fine).

Then run the ledger so the scored checks agree:

```bash
node .claude/component-ledger/build.mjs
```

and confirm each in-scope component's row is still fully compliant (`score: 5` and every flag
`false`).
Note any in-scope component whose `last_reviewed` is blank and suggest `/review-component` for it in
the report. Don't run the review from here: it's a separate, heavier job.

## 2. Fixes that came from a consumer app (decide and record)

Run this part when any change in the range was prompted by testing the layer in a consumer app: the
user said so, the conversation shows it, or a commit fixes something no story showed. Skip it
otherwise. For each such fix:

1. **Why the layer missed it.** Name what was different in the consumer: a font, a real data
   shape, a layout context, Nuxt production inlining, a browser. Record the check that would have
   caught it (a story, a stress-test case, a checklist item) where the next component will meet
   it: a rule, a skill or the compliance checklist, as in part 3's table. Add a story that shows
   the case if the component has none.
2. **What a consumer must change on upgrade.** Renamed or wrapped elements, removed tokens, new
   required config, changed defaults. Each needs a dated `> Changed` note in the component's
   `CONSUMER-STYLING.md` and, when it's more than a one-line CSS edit, a section in
   `.claude/skills/consumer-layer-upgrade.md` titled with the release it ships in (match the
   existing "Upgrading to the ... release (from X or earlier)" sections). An unreleased change is
   titled by what it does, since the version isn't known yet.
3. **Does the fix generalise?** If the technique applies beyond this component (a CSS pattern, a
   measurement trick, a lifecycle trap), add it to the matching pattern skill (for example
   `css-icon-geometry.md`) and grep for other components with the same shape. List those in the
   report; fix them only if the user asks, since each needs its own testing.
4. **Private memory.** Which consumer hit it, the symptom there, and any edits that consumer still
   needs (`project_component_rename_consumers.md` holds pending consumer edits). Never in the
   repo, and never applied to the consumer repo from here.

## 3. Learnings (decide and record)

Look back over the session for things a future session would want to know. Good candidates: a bug
whose cause wasn't obvious, a correction the user made, a pattern that worked and should be
repeated, a check that would have caught a problem earlier, a rule that turned out to be wrong.
Skip anything the code, git history or an existing doc already records.

Sort each one by where it belongs:

| Destination | What goes there |
|---|---|
| `.claude/rules/*.md` | A one-sentence constraint that must hold every time matching files are touched (`paths:`-scoped, links its skill); see CLAUDE.md "Where knowledge goes"; under `consumer/` if it also holds in apps extending the layer (that folder ships) |
| `.claude/skills/*.md` | How-to and patterns for working in this layer; ships with the repo |
| `CLAUDE.md` pitfalls | Incident history for a trap, as a numbered pointer to its rule (the constraint itself goes in a rule) |
| `.claude/skills/component-compliance-checklist.md` | A check every component should pass |
| `/migrate-component` or `/new-component` | A step those commands should take |
| Private memory | Anything naming a consumer app, user preferences, pending consumer edits |

Check each destination for an existing entry first and update it rather than adding a duplicate.
Then write them: decide yourself what's worth keeping and record it, without asking for approval
first (the user would approve them anyway). Leave out anything trivial or already covered. List what
you recorded, and where, in the report so the user can strike anything they disagree with. Consumer
names and pending consumer-repo edits only ever go to private memory.

## 4. Report

Finish with a short report:

- components checked, and per component which docs changed (or "up to date");
- stale references fixed elsewhere;
- the range used (start version to HEAD, plus uncommitted work);
- consumer-originated fixes: what each needed in docs, upgrade steps and pattern skills, and any
  other components with the same shape;
- learnings recorded, and where (one line each, so any can be reverted);
- anything left undone and why (e.g. consumer-repo edits, which are listed in private memory and
  never applied from here). A gap in an in-scope component's own files (its spec, stories,
  snippet, docs) doesn't belong here: fix it before reporting. Only decisions for the user and
  consumer-repo edits stay open.

Mention that `/create-commit-message` will pick the doc changes up with the code.
