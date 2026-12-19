# SPEC-01-9: A changed quoted row reports its tests and files

Status: Approved (2026-12-04)
Approval: content KOtc1Sngctkd; rows ../frd/FRD-01-drift-trace-history.md FR-CHAIN-01-1=o_3W446UVQQS,FR-CHAIN-01-28=dEGJ60oo_OIx,RULE-1=IyEpvEsY5WjE,RULE-15=QE1Udb6Zo3hO,EX-1=x1YFAtpY1-mM,EX-54=bMEfKURsnWLM,EX-55=xYRl22RITkRz
Rests on: ../frd/FRD-01-drift-trace-history.md
Blocked by: none

## Summary

When a spec that is not built quotes a row its parent no longer has, status prints, besides the failure, a warning naming the tests that tag that id and the files the spec names. A warning never changes the exit code. It answers REQ-46 LD-4 (D-52), after SPEC-01-8.

Last change: 2026-12-04, first draft

One spec is one agent run: at most 80 lines, 3 files and one done command. Too big: split it into another spec, never add context. A spec decides nothing new.

## Rows

| EX-54 | RULE-15 | positive | A spec that is not built quotes EX-1, a row of its FRD that has since changed, a test tags FRD-01 EX-1, and the spec names scripts/a.ts | status runs | besides "quoted row not found" it prints a warning naming that test file and scripts/a.ts, and the warning does not change the exit code |
| EX-55 | RULE-15 | boundary | The same spec is built | status runs | it prints no such warning, because a built spec is history |

## Files
| Path | Create or change | Holds |
|---|---|---|
| `scripts/graph.ts` | Change | `rested(g, specId, rowId)`: the covers sources of the row id and the names targets of the spec (EX-54, EX-55) |
| `scripts/check.ts` | Change | In the `status` command, for each "quoted row not found" failure of a spec that is not built, one warning line from `rested` (EX-54, EX-55) |
| `test/graph.test.ts` | Change | The EX-54 and EX-55 tests, with the exit code asserted (EX-54, EX-55) |

## Reuses
- `scripts/graph.ts` `buildGraph`: the covers and names edges of SPEC-01-4; a quoted row that is gone has no quotes edge (EX-44), so the spec's own quoted ids come from its Rows.
- `scripts/check.ts` `checkSpec`: produces the "quoted row not found" failure this warning follows.
- Precedent: SPEC-01-8-cycle-check.md, a status addition read from the graph.

## Tests first
EX-54, EX-55, written before the code, without it in view. EX-54 fails before the build because status prints no warning.

## Build
Status keeps the failure of `checkSpec` unchanged. For each such failure on an approved spec that is not built, it parses the id of the row, calls `rested`, and prints `WARN <spec>: <ID> changed; tests that tag it: <files>; files it names: <paths>`. Both lists may be empty, and the line is still printed. No new failure, no change of exit code.

## Done when
`bun test test/graph.test.ts`

## Out of scope
Tests and files of a changed row in a built spec: history, nothing printed. Row hashes in the record (REQ-44, D-49), which will make this warning fire on a change without a failed quote.

## Open questions
None.
