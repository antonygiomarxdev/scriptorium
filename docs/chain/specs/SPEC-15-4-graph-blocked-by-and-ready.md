# SPEC-15-4: The graph holds blocked-by edges and says which specs are ready

Status: Approved (2026-12-07)
Approval: content P1sKv30dst2T; rows ../frd/FRD-15-spec-blockers.md FR-CHAIN-15-2=XYk_8BsrufJv,FR-CHAIN-15-5=FpZ-A7qlP5gg,FR-CHAIN-15-6=8xsESVmef-aS,FR-CHAIN-15-7=lcFHvH8h9DWO,RULE-4=caLDVHdfuu0N,EX-15=zeyRoqG8Hotl,EX-16=Z7gybCNg9rpr,EX-17=rcWjiuvgnXwF,EX-18=Zw5CR43AeJPI
Rests on: ../frd/FRD-15-spec-blockers.md
Blocked by: SPEC-15-3

## Summary

The graph gets a blocked-by edge from each spec to each spec its `Blocked by:` line names, none for an invalid name, and a `ready` query that lists the specs that are not built and whose blockers are all built. It answers REQ-43 LD-4 and D-57 (4), after SPEC-15-3.

Last change: 2026-12-07, first draft

One spec is one agent run: at most 80 lines, 3 files and one done command. Too big: split it into another spec, never add context. A spec decides nothing new.

## Rows

| EX-15 | RULE-4 | positive | SPEC-01-7 has "Blocked by: SPEC-01-4" | the graph is built | it holds a blocked-by edge from SPEC-01-7 to SPEC-01-4 |
| EX-16 | RULE-4 | positive | SPEC-01-4 is built, and SPEC-01-7, which is blocked by it, is not | the ready specs are asked for | it lists SPEC-01-7 |
| EX-17 | RULE-4 | negative | SPEC-01-4 is not built, and SPEC-01-7 is blocked by it | the ready specs are asked for | it lists SPEC-01-4 and not SPEC-01-7 |
| EX-18 | RULE-4 | boundary | A built spec | the ready specs are asked for | it does not list the built spec |

## Files
| Path | Create or change | Holds |
|---|---|---|
| `scripts/graph.ts` | Change | The edge kind `blockedBy`, added in `buildGraph` for each valid name; `ready(g)`: the ids of the specs not built whose blockers are all built (EX-15, EX-16, EX-17, EX-18) |
| `test/graph.test.ts` | Change | One test per row above, each on a small chain in a temporary folder (EX-15, EX-16, EX-17, EX-18) |
| `.changeset/spec-ready-query.md` | Create | A minor changeset: the graph knows what blocks a spec |

## Reuses
- The names helper that SPEC-15-2 adds to `scripts/check.ts`; `scripts/graph.ts` `buildGraph`, `notBuilt`: the specs and what is not built.
- `scripts/graph.ts` `independent`, `orphans`: other queries over the same graph, the model for `ready`.
- Precedent: SPEC-01-10-independent-specs.md, the spec that built `independent`.

## Tests first
EX-15, EX-16, EX-17, EX-18, written before the code, without it in view. Each fails before the build because there is no `blockedBy` edge and no `ready`.

## Build
Add `"blockedBy"` to the `Edge` kinds. In `buildGraph`, for each spec, for each name from `blockedBy` that is a spec of the same folder and strictly earlier, add an edge from the spec to it; a name that fails adds none. `ready(g)`: take `notBuilt(g)` as the unbuilt set; keep each unbuilt spec whose `blockedBy` targets are all outside that set; return ids sorted. A spec with no edge is ready when it is not built.

## Done when
`bun test test/graph.test.ts`

## Out of scope
The command that prints it (SPEC-15-5). The task pile taking the edges: a field-report issue in puppeteering.

## Open questions
None.
