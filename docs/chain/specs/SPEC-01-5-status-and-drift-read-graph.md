# SPEC-01-5: Status and drift read the graph

Status: Approved (2026-12-04)
Approval: content 3rIfypdvXFUf; rows ../frd/FRD-01-drift-trace-history.md FR-CHAIN-01-22=HqBAbTMkdoYw,FR-CHAIN-01-23=FGIUONpOvIIt,RULE-12=GHr71KmOD7Kg,EX-43=feDQacbTVB71
Rests on: ../frd/FRD-01-drift-trace-history.md
Blocked by: none

## Summary

`check.ts status` builds the graph once and passes its documents to the drift report, so a run walks the chain once, not three times. A pure move: every verdict stays as it is. It answers REQ-46 LD-1 (D-52), after SPEC-01-4.

Last change: 2026-12-04, first draft

One spec is one agent run: at most 80 lines, 3 files and one done command. Too big: split it into another spec, never add context. A spec decides nothing new.

## Rows

| EX-43 | RULE-12 | boundary | A chain of several documents | status runs | the chain is walked once for status, drift and the rest, not once for each |

## Files
| Path | Create or change | Holds |
|---|---|---|
| `scripts/check.ts` | Change | The `status` command builds the graph once and takes `docs` from it for the table, `driftFails` and the drifted list (EX-43) |
| `scripts/drift.ts` | Change | `driftReport` and `driftFails` take the documents as an optional argument, as `parents` already does (EX-43) |
| `test/graph.test.ts` | Change | The EX-43 test: it counts calls of `chainStatus` during one status run and expects 1 (EX-43) |

## Reuses
- `scripts/graph.ts` `buildGraph`: built in SPEC-01-4; its `docs` are those of `chainStatus`.
- `scripts/drift.ts` `parents`: already takes `docs` as a default argument; the two functions above follow it.
- `scripts/gate.ts` `chainState`: the same move for the gate, made in REQ-45.
- Precedent: SPEC-01-7-gate-computes-chain-once.md, the same move in the gate.

## Tests first
EX-43, written before the code, without it in view. It fails before the build because status calls `chainStatus` three times. It counts calls and never time, and puts no counter in production code. The existing tests of status and drift stay as they are and pass.

## Build
In the `status` command, `const g = buildGraph(root, testDirs)` once; `driftFails(root, g.docs)`, `driftReport(root, g.docs)`, and `docs` for the table come from it. `driftReport(root, docs = chainStatus(root).docs)` and `driftFails(root, docs?)` pass it on. Output, order and exit code do not change; the reviewer compares the status output before and after on this repository.

## Done when
`bun test test/graph.test.ts test/drift.test.ts test/check.test.ts`

## Out of scope
Trace and the gate (SPEC-01-6). `approve` and `clear`, which call `chainStatus` once per command.

## Open questions
None.
