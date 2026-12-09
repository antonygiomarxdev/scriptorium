# SPEC-02-10: The invariant skill gets a pass that attacks the invariants

Status: Approved (2026-12-04)
Approval: content 5oJLbvByg6pB; rests on ../frd/FRD-02-small-specs-states.md eyo8mK3md94c
Rests on: ../frd/FRD-02-small-specs-states.md
Blocked by: none

## Summary

The invariant skill gains a pass that lists the invariants the code assumes, writes each as an INVARIANTS row with its check, and attacks each with a property test that holds or yields a counterexample. It answers REQ-38 LD-2 (D-43).

Last change: 2026-12-04, first draft

One spec is one agent run: at most 80 lines, 3 files and one done command. Too big: split it into another spec, never add context. A spec decides nothing new.

## Rows

| EX-44 | RULE-12 | positive | The text of the invariant skill | the text test reads it | it holds the pass that lists assumed invariants, writes them as INVARIANTS rows, and the word "counterexample" |

## Files
| Path | Create or change | Holds |
|---|---|---|
| `skills/invariant/SKILL.md` | Change | A section "Find the invariants the code assumes", naming the pass, the INVARIANTS row each one becomes, and the property test that attacks it (EX-44) |
| `test/text.test.ts` | Change | A test that reads the skill and expects the pass, the row format and "counterexample" (EX-44) |

## Reuses
- `skills/invariant/SKILL.md` steps 2 to 4: the row format and the FRD listing stay as they are; the pass feeds them.
- `test/text.test.ts` `read`: the helper that reads a skill.
- Precedent: SPEC-02-9-fix-skill-diagnosis.md, the same kind of skill text and test.

## Tests first
EX-44, written before the code, without it in view. It fails before the build because the skill has no such pass.

## Build
In `skills/invariant/SKILL.md`, a section after "How to write a row": read the code under one slice and list each rule it relies on without a row; write each as an INVARIANTS row with its check; attack it with a property test, a seeded `bun:test` loop with no new dependency and no shrinking, that either holds or yields a counterexample; a counterexample is a bug to report, not a row to drop. The test cites the row with `covers`.

## Done when
`bun test test/text.test.ts`

## Out of scope
Formal proof. A worked row in `examples/larder/docs/INVARIANTS.md`. The check on fix specs (SPEC-02-8).

## Open questions
None.
