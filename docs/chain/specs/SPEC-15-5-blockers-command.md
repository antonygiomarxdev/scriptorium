# SPEC-15-5: A command that prints the open blockers of each spec

Status: Approved (2026-12-07)
Approval: content nWk-TWtWfgVs; rows ../frd/FRD-15-spec-blockers.md FR-CHAIN-15-2=XYk_8BsrufJv,FR-CHAIN-15-5=FpZ-A7qlP5gg,FR-CHAIN-15-6=8xsESVmef-aS,FR-CHAIN-15-7=lcFHvH8h9DWO,RULE-4=caLDVHdfuu0N,EX-19=Dr9rE1daUIbb,EX-20=XU1pp8OJTkxR
Rests on: ../frd/FRD-15-spec-blockers.md
Blocked by: SPEC-15-4

## Summary

`bun scripts/check.ts blockers <folder>` prints one line `<spec>: <its blockers that are not built>` for each spec that is not built and has such a blocker, and nothing for the others, so the lead can copy the lines into the blockers of the task pile. It answers REQ-43 LD-4 and D-57 (4), after SPEC-15-4.

Last change: 2026-12-07, first draft

One spec is one agent run: at most 80 lines, 3 files and one done command. Too big: split it into another spec, never add context. A spec decides nothing new.

## Rows

| EX-19 | RULE-4 | positive | SPEC-01-7 is blocked by SPEC-01-4, which is not built, and by SPEC-01-5, which is built | blockers are asked for its folder | it prints "SPEC-01-7: SPEC-01-4" |
| EX-20 | RULE-4 | boundary | Every blocker of SPEC-01-7 is built | blockers are asked for its folder | it prints nothing for SPEC-01-7 and exits 0 |

## Files
| Path | Create or change | Holds |
|---|---|---|
| `scripts/check.ts` | Change | The verb `blockers <folder>` in the command line: builds the graph, and prints the line for each spec in the folder that is not built and has an unbuilt blocker (EX-19, EX-20) |
| `test/check.test.ts` | Change | The EX-19 and EX-20 tests, each on a small chain in a temporary folder (EX-19, EX-20) |
| `.changeset/spec-blockers-command.md` | Create | A minor changeset: `check.ts blockers <folder>` |

## Reuses
- `scripts/graph.ts` `buildGraph`, the `blockedBy` edges and `notBuilt` (SPEC-15-4); `scripts/check.ts` the `independent` verb, the model for a graph verb that takes a folder.
- `scripts/testfiles.ts` `testFiles`: the test files the graph reads, as for the other verbs.
- Precedent: SPEC-01-10-independent-specs.md, the verb `independent`.

## Tests first
EX-19, EX-20, written before the code, without it in view. Each fails before the build because the verb `blockers` does not exist and the command exits 2.

## Build
In the verb table of `check.ts`, next to `independent`, add `blockers`: build the graph as `independent` does; for each spec of the folder that is unbuilt, collect the targets of its `blockedBy` edges that are unbuilt, in the order of the line; print `<spec id>: <names joined by ", ">` when any, using the spec's `SPEC-NN-k` id. Exit 0, also with no output.

## Done when
`bun test test/check.test.ts`

## Out of scope
The query itself (SPEC-15-4). The puppeteering side: a field-report issue, not built here.

## Open questions
None.
