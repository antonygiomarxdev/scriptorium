# SPEC-01-10: Which specs are independent

Status: Approved (2026-12-04)
Approval: content vQb2Kw7MHp3W; rows ../frd/FRD-01-drift-trace-history.md FR-CHAIN-01-29=G914UQykcbB5,RULE-16=E9mrBqqibrE4,EX-56=RQP3hClbtbPF,EX-57=mPf4vLuBaYpZ,EX-58=1_TUv9D2TSc1
Rests on: ../frd/FRD-01-drift-trace-history.md
Blocked by: none

## Summary

`check.ts independent` groups the specs that are not built so that two specs share a group only through a path in their Files tables; specs in different groups can be built at the same time. The puppeteering plugin reads it to order tasks. It answers REQ-46 LD-5 (D-52), after SPEC-01-9.

Last change: 2026-12-04, first draft

One spec is one agent run: at most 80 lines, 3 files and one done command. Too big: split it into another spec, never add context. A spec decides nothing new.

## Rows

| EX-56 | RULE-16 | positive | Two specs that are not built, one naming scripts/a.ts and the other scripts/b.ts | independent specs are asked for | each is in its own group |
| EX-57 | RULE-16 | positive | The same, and both also name scripts/c.ts | independent specs are asked for | both are in one group |
| EX-58 | RULE-16 | boundary | A built spec and a spec that is not built both name scripts/a.ts | independent specs are asked for | the built spec is not listed, and the other is in a group of its own |

## Files
| Path | Create or change | Holds |
|---|---|---|
| `scripts/graph.ts` | Change | `independent(g)`: the specs that are not built, grouped by connected components over shared names targets (EX-56, EX-57, EX-58) |
| `scripts/check.ts` | Change | The command `independent [root]`, one line per group (EX-56, EX-57, EX-58) |
| `test/graph.test.ts` | Change | The EX-56, EX-57 and EX-58 tests (EX-56, EX-57, EX-58) |

## Reuses
- `scripts/graph.ts` `buildGraph`: the names edges of SPEC-01-4.
- `scripts/check.ts` `chainStatus`: the approved and built state of each spec, as status shows it.
- Precedent: SPEC-01-7-impact-and-orphans.md, a command that prints lines from the graph.

## Tests first
EX-56, EX-57, EX-58, written before the code, without it in view. They fail before the build because the command does not exist.

## Build
`independent(g)` takes the specs that are not built, links two when they have a names target in common, and returns the connected groups, each sorted by spec id. The command prints one line per group, `group n: SPEC-a, SPEC-b`. It looks at Files paths only; shared quoted rows do not link specs (REQ-46 LD-5).

## Done when
`bun test test/graph.test.ts`

## Out of scope
The puppeteering plugin's use of it. Ordering by Blocked by lines (REQ-43).

## Open questions
None.
