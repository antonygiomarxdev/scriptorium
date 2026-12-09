# SPEC-02-11: Refuse a test that computes its expected value like the code

Status: Approved (2026-12-04)
Approval: content 0IZqbyySPKgU; rests on ../frd/FRD-02-small-specs-states.md eyo8mK3md94c
Rests on: ../frd/FRD-02-small-specs-states.md
Blocked by: none

## Summary

The spec skill and the review skill say a test whose expected value is computed the way the code computes it is refused, because it passes by construction, and that the expected value comes from a literal or the FRD example. It answers REQ-38 LD-3 (D-43).

Last change: 2026-12-04, first draft

One spec is one agent run: at most 80 lines, 3 files and one done command. Too big: split it into another spec, never add context. A spec decides nothing new.

## Rows

| EX-45 | RULE-11 | negative | The text of the spec skill and of the review skill | the text test reads them | each refuses a test whose expected value is computed the way the code computes it, and says to take it from a literal or the FRD example |
| EX-47 | RULE-11 | positive | The text of the review skill | the text test reads it | it says a test whose expected value is a literal or the FRD example is accepted, as the source of the expected value |

## Files
| Path | Create or change | Holds |
|---|---|---|
| `skills/spec/SKILL.md` | Change | In "Tests are written first, blind", a sentence refusing a computed expected value and naming the literal and the FRD example as its sources (EX-45) |
| `skills/review/SKILL.md` | Change | A finding class next to "New code that repeats code": a test whose expected value is computed by the code under test, or a copy of it, fails citing the row; a literal or the FRD example is accepted (EX-45, EX-47) |
| `test/text.test.ts` | Change | A test that reads both skills for the refusal and the sources, and one for the acceptance in the review skill (EX-45, EX-47) |

## Reuses
- `skills/review/SKILL.md` "Round 1: list every finding": the list of finding classes the new one joins.
- `test/text.test.ts` `read`: the helper that reads a skill.
- Precedent: SPEC-02-9-fix-skill-diagnosis.md, the same kind of skill text and test.

## Tests first
EX-45, EX-47, written before the code, without it in view. Both fail before the build because neither skill says it.

## Build
One sentence in each skill. Spec skill: "A test's expected value comes from a known literal or the FRD example, never from the code the test checks, nor from a copy of it." Review skill: the same as a finding class, a FAIL that cites the row, with the literal or the FRD example named as what is accepted.

## Done when
`bun test test/text.test.ts`

## Out of scope
A new rework cause in `docs/metrics/rework.md`, which would be a fourth file: its own spec if no cause fits. The tester agent itself, which lives in the puppeteering plugin. The two-axis split of the review (REQ-42).

## Open questions
None.
