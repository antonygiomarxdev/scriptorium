# SPEC-02-9: The fix skill starts from a reproduction and ends with a watched failure

Status: Approved (2026-12-04)
Approval: content 7_AeE3Us8rhr; rests on ../frd/FRD-02-small-specs-states.md eyo8mK3md94c
Rests on: ../frd/FRD-02-small-specs-states.md
Blocked by: none

## Summary

The fix skill gains the diagnosis steps and the property test: one fast command that reproduces the symptom, three to five ranked causes with a prediction each, one variable at a time, the regression test watched failing, and a `Fix of:` line plus a `property:` test for the spec. It answers REQ-38 LD-4 and the skill side of LD-1 (D-43, D-51).

Last change: 2026-12-04, first draft

One spec is one agent run: at most 80 lines, 3 files and one done command. Too big: split it into another spec, never add context. A spec decides nothing new.

## Rows

| EX-46 | RULE-12 | positive | The text of the fix skill | the text test reads it | it holds, in this order: a command that reproduces the symptom, three to five causes ranked with a prediction each, one variable at a time, and the regression test watched failing |
| EX-48 | RULE-12 | negative | A copy of the fix skill text with the regression test watched failing taken out | the text test reads it | it fails and names the missing step |

## Files
| Path | Create or change | Holds |
|---|---|---|
| `skills/fix/SKILL.md` | Change | Between step 2 and step 3, the diagnosis steps in that order; in step 3, the `Fix of: <request>` line and the property test with its `// property:` tag (EX-46, EX-48) |
| `test/text.test.ts` | Change | A test that reads the skill and checks the four steps appear in order, and a test that removes the last one from a copy and expects the check to fail (EX-46, EX-48) |

## Reuses
- `test/text.test.ts` `read`: the helper that reads a skill; its tests of other skills are the pattern.
- Precedent: SPEC-11-3-diagram-practices.md, a small spec that changes skill text and its text test.

## Tests first
EX-46, EX-48, written before the code, without it in view. EX-46 fails before the build because the skill has none of the steps. The check of the order is one function the two tests share, so the mutant of EX-48 fails it.

## Build
In `skills/fix/SKILL.md`, after "Find the row", a step "Diagnose": build one fast command that reproduces the exact symptom and fails; rank three to five causes, each with a prediction; test them one variable at a time; end with the regression test watched failing. In "Write one small spec", add the `Fix of: <request>` line under `Rests on:` and one property test, a seeded loop in `bun:test`, tagged `// property: <slice>/FRD-NN/EX-n`.

## Done when
`bun test test/text.test.ts`

## Out of scope
The check that reads the tag (SPEC-02-8). The invariant pass (SPEC-02-10) and the refusal of computed expectations (SPEC-02-11).

## Open questions
None.
