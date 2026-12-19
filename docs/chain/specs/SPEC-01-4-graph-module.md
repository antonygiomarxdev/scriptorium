# SPEC-01-4: The chain as a graph module

Status: Approved (2026-12-04)
Approval: content DHbWziyNcdhD; rows ../frd/FRD-01-drift-trace-history.md FR-CHAIN-01-1=o_3W446UVQQS,FR-CHAIN-01-22=HqBAbTMkdoYw,FR-CHAIN-01-23=FGIUONpOvIIt,RULE-1=IyEpvEsY5WjE,RULE-12=GHr71KmOD7Kg,EX-1=x1YFAtpY1-mM,EX-42=-EZXMJ11swlA,EX-44=eWag8zJRR--g
Rests on: ../frd/FRD-01-drift-trace-history.md
Blocked by: none

## Summary

A new module builds the chain as one value: nodes for documents, rows, tests and files, each with a hash of its text, and typed edges between them. Nothing reads it yet, so no verdict changes. It answers REQ-46 LD-1 (D-52); the readers move in SPEC-01-5 and SPEC-01-6.

Last change: 2026-12-04, first draft

One spec is one agent run: at most 80 lines, 3 files and one done command. Too big: split it into another spec, never add context. A spec decides nothing new.

## Rows

| EX-42 | RULE-12 | positive | FRD-01 defines EX-1, a spec rests on it, quotes EX-1 and names scripts/a.ts in its Files table, and a test tags EX-1 | the graph is built | it holds a node for the FRD, the row EX-1, the spec, the test and scripts/a.ts, with the edges spec rests on FRD, spec quotes EX-1, test covers EX-1 and spec names scripts/a.ts |
| EX-44 | RULE-12 | negative | A spec quotes a row that its FRD no longer has | the graph is built and status runs | the graph has no quotes edge for that row, and status fails as before with "quoted row not found" |

## Files
| Path | Create or change | Holds |
|---|---|---|
| `scripts/graph.ts` | Create | `buildGraph(root, testDirs)` returning `{ nodes, edges, docs }` (EX-42, EX-44) |
| `scripts/gate.ts` | Change | `filesRows` exported, so the graph reads a spec's Files paths with the rule the gate uses (EX-42) |
| `test/graph.test.ts` | Create | The EX-42 test of nodes and edges and the EX-44 test of the missing row (EX-42, EX-44) |

## Reuses
- `scripts/check.ts` `chainStatus`: the documents, their kind, parent and status; the graph wraps it and adds rows.
- `scripts/trace.ts` `frdIds`, `scanTags`: the ids an FRD defines and the covers tags of the tests.
- `scripts/drift.ts` `fingerprint`: the hash of a text, used for every node.
- `scripts/gate.ts` `filesRows`: the paths of a spec's Files table.
- Precedent: SPEC-01-3-trace-report.md, a small spec that adds one exported function and its tests.

## Tests first
EX-42, EX-44, written before the code, without it in view. Both fail before the build because `scripts/graph.ts` does not exist.

## Build
`type Node = { id: string; kind: "doc" | "row" | "test" | "file"; hash: string }`; `type Edge = { from: string; to: string; kind: "restsOn" | "quotes" | "covers" | "names" | "cites" }`. Ids: a document is its path from the root with forward slashes, a row is `<document id>#<ID>`, a test or a file is its path. `buildGraph` lists documents with `chainStatus`, adds a row node for each id `frdIds` finds, a restsOn edge for each parent, a quotes edge for each quoted row found in its parent, a covers edge for each tag, a names edge for each Files path. A quoted row not found makes no edge. It reads nothing twice and writes nothing. A cites edge is added in SPEC-01-7.

## Done when
`bun test test/graph.test.ts`

## Out of scope
Any reader of the graph (SPEC-01-5, SPEC-01-6). The queries (SPEC-01-7 and after). Row hashes in the approval record (REQ-44, D-49).

## Open questions
None.
