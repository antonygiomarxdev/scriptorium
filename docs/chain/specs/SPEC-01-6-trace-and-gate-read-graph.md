# SPEC-01-6: Trace and the gate read the graph

Status: Approved (2026-12-04)
Approval: content 9hp0pnhiNKMz; rows ../frd/FRD-01-drift-trace-history.md FR-CHAIN-01-22=HqBAbTMkdoYw,FR-CHAIN-01-23=FGIUONpOvIIt,RULE-12=GHr71KmOD7Kg,EX-45=gv6xgv0s1svh
Rests on: ../frd/FRD-01-drift-trace-history.md
Blocked by: none

## Summary

The trace scan and the gate take their FRDs, quoting specs, tags and documents from the graph, and no longer list folders or call the chain walk themselves. A pure move: every verdict stays as it is. It answers REQ-46 LD-1 (D-52), after SPEC-01-5.

Last change: 2026-12-04, first draft

One spec is one agent run: at most 80 lines, 3 files and one done command. Too big: split it into another spec, never add context. A spec decides nothing new.

## Rows

| EX-45 | RULE-12 | boundary | The sources of drift, trace and the gate | a test reads them | none of them lists a folder or calls the chain walk itself: they take their documents from the graph |

## Files
| Path | Create or change | Holds |
|---|---|---|
| `scripts/trace.ts` | Change | `traceFails` and `traceReport` read FRD rows, quoting specs and tags from the graph; `loadFrds`, `quotingSpecs` and the folder listing go (EX-45) |
| `scripts/gate.ts` | Change | `chainState` takes `docs` from the graph (EX-45) |
| `scripts/graph.ts` | Change | What trace needs beyond SPEC-01-4: the waivers and the approved and superseded flags of each FRD, and the quoted ids of each spec, as node data (EX-45) |
| `test/graph.test.ts` | Change | The EX-45 test: it reads `scripts/drift.ts`, `scripts/trace.ts` and `scripts/gate.ts` and expects no `readdirSync` and no `chainStatus(` call outside a default argument (EX-45) |

## Reuses
- `scripts/graph.ts` `buildGraph`: SPEC-01-4, and the status move of SPEC-01-5.
- `scripts/trace.ts` `traceFails`, `traceReport`: kept, with the same results.
- `scripts/gate.ts` `chainState`, `gateFile`: kept, with the same results.
- Precedent: SPEC-01-5-status-and-drift-read-graph.md, the same move for status and drift.

## Tests first
EX-45, written before the code, without it in view. It fails before the build because `scripts/trace.ts` lists the docs folders. The tests of trace and the gate stay as they are and pass unchanged: that is the proof the verdicts do not change.

## Build
`traceFails(docsRoot, testDirs, pin)` builds or receives the graph and reads FRDs, specs and tags from its nodes and edges; the rules of D-37, D-42 and SPEC-02-8 keep their text. `chainState(root)` takes `docs` from the graph. The reviewer compares the output of trace and of `gateFile` before and after on this repository, as REQ-45 did.

## Done when
`bun test test/graph.test.ts test/trace.test.ts test/gate.test.ts test/drift.test.ts test/check.test.ts`

## Out of scope
The queries (SPEC-01-7 and after). A cache across runs (D-50).

## Open questions
None.
