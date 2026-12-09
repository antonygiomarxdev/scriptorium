# SPEC-13-6: The status skill asks for the semantic check

Status: Approved (2026-12-04)
Approval: content 5BceDYFVZ_6O; rests on ../frd/FRD-13-narrow-reapproval.md MV7efrmwPKwE
Rests on: ../frd/FRD-13-narrow-reapproval.md
Blocked by: none

## Summary

The status skill tells an agent that finds a spec suspect by a row to read the changes of that spec, to say "still fits" with the reason or "does not fit" naming what no longer matches, and to leave the clear or the fix to the owner. It answers REQ-44 LD-2 (D-49), after SPEC-13-4.

Last change: 2026-12-04, first draft

One spec is one agent run: at most 80 lines, 3 files and one done command. Too big: split it into another spec, never add context. A spec decides nothing new.

## Rows

| EX-14 | RULE-2 | positive | The text of the status skill | the text test reads it | it tells the agent to read the changes of a spec suspect by a row, to answer "still fits" with the reason or "does not fit" naming what no longer matches, and leaves the clear or the fix to the owner |

## Files
| Path | Create or change | Holds |
|---|---|---|
| `skills/status/SKILL.md` | Change | A paragraph for a spec suspect by a row: run `bun scripts/drift.ts changes <spec>`, compare each old and new text with what the spec builds, answer "still fits" with the reason or "does not fit" naming what no longer matches, then ask the owner to clear or fix (EX-14) |
| `test/text.test.ts` | Change | A test that reads the skill and expects the command, both answers and the owner's step (EX-14) |

## Reuses
- `skills/status/SKILL.md` line 16, the text on an approved document that fails: the paragraph goes beside it.
- `test/text.test.ts` `read`: the helper that reads a skill.
- Precedent: SPEC-02-10-invariant-pass.md, the same kind of skill text and test.

## Tests first
EX-14, written before the code, without it in view. It fails before the build because the skill has no such paragraph.

## Build
In `skills/status/SKILL.md`, after the text on a suspect document: for a spec suspect by a row, run the changes report; for each row compare the old and the new text with what the spec builds; report "still fits" with the reason, or "does not fit" naming what in the spec no longer matches; a change of spacing or a typo is "still fits" in one line; the owner then clears the spec or has it fixed, and the agent does neither.

## Done when
`bun test test/text.test.ts`

## Out of scope
The report itself (SPEC-13-4). Any record of the agent's answer: it is said in the pull request, not stored.

## Open questions
None.
