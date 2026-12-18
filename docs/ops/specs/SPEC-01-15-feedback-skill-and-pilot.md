# SPEC-01-15: The feedback skill, and one chain skill that points to it

Status: Approved (2026-12-18)
Approval: content bhcW8nZ7N1eJ; rests on ../../requests/REQ-57-feedback-at-every-step.md Vx1QWdcAP6QD
Rests on: ../../requests/REQ-57-feedback-at-every-step.md
Blocked by: none

## Summary

One run: write the `feedback` skill, add the "If it fails" block to the `request` skill as the first of the chain skills, and add a test that fails a listed chain skill without the block. Later specs add the other skills to the list, a few at a time.

Last change: 2026-12-18, written from REQ-57 (D-66)

One spec is one agent run: at most 80 lines, 3 files and one done command. Too big: split it into another spec, never add context. A spec decides nothing new.

## Rows

- FB-1: one new skill `feedback`: what to record at the step, the `R-n` row with step and cause for the project, and a draft `agent-feedback` issue only when the gap is in Scriptorium itself (format, template, skill, `check.ts`). The lead searches open issues first, shows the draft to the owner, and never creates it automatically.
- FB-3: a test fails a chain skill without that block; its test passes a good skill and fails a mutant without it.

## Files
| Path | Create or change | Holds |
|---|---|---|
| `skills/feedback/SKILL.md` | Create | The record at the step, the `R-n` row, the draft issue only for a gap in Scriptorium, the duplicate search, the owner's yes (FB-1) |
| `skills/request/SKILL.md` | Change | An "If it fails" block of 3 lines at most, ending the file, pointing to `/scriptorium:feedback` (FB-3) |
| `skills/scriptorium/SKILL.md` | Change | `/scriptorium:feedback` in the list of skills of the chain (FB-1) |

## Reuses
- `test/text.test.ts` `read`: the helper that reads a skill file; the new test is written in the same file.
- Precedent: SPEC-01-14-release-bump-passes-the-gate.md, an ops spec resting on a request whose Decision rows carry ids.

## Tests first
FB-1, FB-3, written in `test/text.test.ts` before the skills, without them in view. A test names `skills/feedback/SKILL.md` and expects the words `R-n`, `agent-feedback`, `duplicate` and `owner`. A helper `ifItFails(text)` returns an empty list when the file ends with a `## If it fails` section of 1 to 3 non-empty lines that contains `/scriptorium:feedback`, and one message per failure otherwise. A test expects `[]` from it for `skills/request/SKILL.md`, and expects messages from three mutants: the section missing, a 4-line section, and a section with no pointer. Every test carries `covers: ops/REQ-57/FB-1` or `covers: ops/REQ-57/FB-3`.

## Build
```ts
// test/text.test.ts
const WITH_BLOCK = ["request"]; // chain skills that already carry the block; each later spec adds names
function ifItFails(text: string): string[]; // [] when the file ends with the block, else one message per failure
```
The `feedback` skill has a front matter with `name` and `description`, then three parts: what to record at any step (the `R-n` row of `docs/metrics/rework.md` with its step and cause), when to draft an issue (only when the gap is in Scriptorium itself, never when a project's own text is unclear), and how (search open issues with the label `agent-feedback` first, add to a match, show the draft to the owner, create nothing without a yes). The block of `request` is: "## If it fails" then 2 or 3 lines: if the rule above was unclear or wrong, or this step failed, follow `/scriptorium:feedback`.

## Done when
`bun test test/text.test.ts`

## Out of scope
The other chain skills (the next specs add them to `WITH_BLOCK`); the label `agent-feedback` on the repository; any Augur hook.

## Open questions
None.
