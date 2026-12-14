# SPEC-01-14: A release bump commit passes the gate

Status: Approved (2026-12-14)
Approval: content 4_ltbPDZKrGa; rests on ../../requests/REQ-52-release-bump-passes-the-gate.md uJZumEF9md0d
Rests on: ../../requests/REQ-52-release-bump-passes-the-gate.md
Blocked by: none

## Summary

One run: teach the pre-commit gate that a release bump commit — only `package.json`, `.claude-plugin/plugin.json` and `CHANGELOG.md` changed, and changesets deleted — passes without a spec and without a new changeset. Any other code file keeps the gate.

Last change: 2026-12-14, narrowed after the review rounds; Files row for the second empty changeset and the no-deletion test

One spec is one agent run: at most 80 lines, 3 files and one done command. Too big: split it into another spec, never add context. A spec decides nothing new.

## Rows
Quoted from: ../../requests/REQ-52-release-bump-passes-the-gate.md
- RB-1: a release bump commit changes only `package.json`, `.claude-plugin/plugin.json` and `CHANGELOG.md`, and deletes `.changeset/*.md` files; the pre-commit gate and the changeset rule let it pass.
- RB-2: a commit that also changes any other file still needs an approved spec naming that file and a new changeset.

## Files
| Path | Create or change | Holds |
|---|---|---|
| `scripts/pre-commit.ts` | Change | A release bump commit skips the gate for the three files and the changeset rule; any other file keeps both (RB-1, RB-2) |
| `test/hooks.test.ts` | Change | Pre-commit passes a staged bump (RB-1) and refuses the same bump plus a code file (RB-2) |
| `.changeset/release-bump-gate.md` | Create | An empty changeset: no user of the plugin notices this |
| `.changeset/release-bump-gate-narrow.md` | Create | A second empty changeset for the round-2 build commit: no user of the plugin notices this |

## Reuses
- `test/hooks.test.ts` `project`: a temporary git project, with its `git` and `hook` helpers.
- `scripts/pre-commit.ts` `changesetRule`: the pure rule, and the name-status parsing it already does.

## Tests first
Write the pre-commit behaviour tests before the change:
- RB-1: a chain project (docs/PRODUCT.md, a format 2 pin, `.changeset/config.json`) with package.json, plugin.json, CHANGELOG.md and one changeset file committed; stage a version bump in the three files and delete the changeset; the hook passes (exit 0). Today it fails on the gate and on the changeset rule.
- RB-2: the same staged bump plus a new code file under scripts/, and again with a modified `.changeset/config.json` instead of the code file; the hook fails (exit 1), names the code file for the gate, and the changeset rule refuses it too.
- RB-1, negative: a commit that modifies the three bump files and deletes no changeset; the hook fails (exit 1) with `Changeset missing:`.
Run `bun test test/hooks.test.ts --timeout 120000`: the RB-1 test is red; the RB-2 tests are green, except the `.changeset/config.json` one, red until the Build narrows the bump; the no-deletion test is green and guards the deletion check.

## Build
In `scripts/pre-commit.ts`:
1. Add a pure `releaseBump(nameStatus: string[]): boolean`, using the same row parsing as `changesetRule`: true when every row is an add or modify (not a delete) of `package.json`, `.claude-plugin/plugin.json` or `CHANGELOG.md`, or a deletion of a `.changeset/<name>.md`, `package.json` is one of those changed paths, and at least one changeset is deleted. A rename, a modified `.changeset/config.json` or a deleted `package.json` makes it false.
2. `changesetRule`: return `[]` when `releaseBump(nameStatus)` is true.
3. In the main block, compute the staged name-status rows once; when `releaseBump` is true, leave the three files out of the `gateFile` loop (the `.scriptorium/` exclusion stays).
Change nothing else.

## Done when
`bun test test/hooks.test.ts --timeout 120000`

## Out of scope
`CLAUDE.md`, whose release step already says this; any other change to `gate.ts` or to the rework, docs and trace checks.

## Open questions
None.
