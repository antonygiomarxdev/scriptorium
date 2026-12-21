# SPEC-01-17: The ops and review skills end with the "If it fails" block

Status: Approved (2026-12-21)
Approval: content yAZ2jPv_aI8Q; rests on ../../requests/REQ-57-feedback-at-every-step.md Vx1QWdcAP6QD
Rests on: ../../requests/REQ-57-feedback-at-every-step.md
Blocked by: none

## Summary

One run: add the "If it fails" block, pointing to `/scriptorium:feedback`, to the `ops` skill and to the `review` skill, and add both names to the list of skills the text test checks. It is the second batch after `request`; `prd`, `frd`, `spec` and `fix` follow in a later spec. It answers REQ-57 (D-66).

Last change: 2026-12-21, approved by the owner

One spec is one agent run: at most 80 lines, 3 files and one done command. Too big: split it into another spec, never add context. A spec decides nothing new.

## Rows

- FB-2: each chain skill ends with a block "If it fails" of at most three lines, pointing to the `feedback` skill.
- FB-3: a test fails a chain skill without that block; its test passes a good skill and fails a mutant without it.

## Files
| Path | Create or change | Holds |
|---|---|---|
| `skills/ops/SKILL.md` | Change | An "If it fails" block of 3 lines at most, ending the file, pointing to `/scriptorium:feedback` (FB-2) |
| `skills/review/SKILL.md` | Change | The same block, ending the file (FB-2) |
| `test/text.test.ts` | Change | `WITH_BLOCK` lists `ops` and `review` (FB-3) |
| `.changeset/if-it-fails-ops-review.md` | Create | A patch changeset: two more skills tell the agent how to give feedback |

## Reuses
- `test/text.test.ts` `WITH_BLOCK` and `ifItFails`: the test that already reads every listed skill; only the list grows.
- Precedent: SPEC-01-15-feedback-skill-and-pilot.md, which added the block to `request`; copy its wording.

## Tests first
FB-3: add `ops` and `review` to `WITH_BLOCK` in `test/text.test.ts` first and watch the existing test `FB-3: each chain skill in WITH_BLOCK ends with the 'If it fails' block` fail for both. The test carries `covers: ops/REQ-57/FB-3`. FB-2 is what the two blocks make true.

## Build
Add to the end of each of the two skill files, after a blank line, the block of `skills/request/SKILL.md`: the heading `## If it fails` then two lines: "If this step failed, or a rule above was unclear or wrong, follow `/scriptorium:feedback`." and "Record it in the project's rework queue before you go on." The block must be the last section of the file.

## Done when
`bun test test/text.test.ts`

## Out of scope
The other chain skills (`prd`, `frd`, `spec`, `fix`), changing the wording of the block, and any Augur hook.

## Open questions
None.
