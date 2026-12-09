# SPEC-13-1: Approve writes the rows a spec quotes

Status: Approved (2026-12-04)
Approval: content O3kF7PDL993W; rests on ../frd/FRD-13-narrow-reapproval.md MV7efrmwPKwE
Rests on: ../frd/FRD-13-narrow-reapproval.md
Blocked by: none

## Summary

When the owner approves a spec, at any format, its Approval line lists the hash of each row it quotes and of each row those rows name, followed through, and no hash of the whole parent. It answers REQ-44 LD-1 (D-49, D-55) and is the first of six specs.

Last change: 2026-12-04, first draft

One spec is one agent run: at most 80 lines, 3 files and one done command. Too big: split it into another spec, never add context. A spec decides nothing new.

## Rows

| EX-3 | RULE-1 | positive | A spec quotes EX-1, EX-1 names RULE-1, RULE-1 covers FR-1, all in its FRD | the owner approves the spec | its Approval line lists the hash of EX-1, RULE-1 and FR-1 of that FRD, and no hash of the whole FRD |
| EX-17 | RULE-3 | boundary | A project pinned to format 5 | the owner approves a spec | its Approval line lists the rows, as at any format |

## Files
| Path | Create or change | Holds |
|---|---|---|
| `scripts/graph.ts` | Change | `rowDeps(g, specId)`: the ids and hashes of the rows the spec quotes and of the rows of that document they name, followed through, from the row nodes and a new `needs` edge from a row to each row of its document that its text names (EX-3) |
| `scripts/drift.ts` | Change | `approve` writes the row record whatever the format pin (EX-3, EX-17) |
| `test/drift.test.ts` | Change | The EX-3 and EX-17 tests, each on a small chain in a temporary folder (EX-3, EX-17) |

## Reuses
- `scripts/graph.ts` `buildGraph` row nodes and `quotes` edges: the rows a spec quotes and their hashes (D-52).
- `scripts/drift.ts` `record`, `parentHashes`, `approve`: the write path; the new record replaces `parentHashes` for a spec.

## Tests first
EX-3 and EX-17, written before the code, without it in view. Each fails before the build because the line holds one hash of the whole FRD; EX-17 runs on a project pinned to format 5.

## Build
The record for a spec, at every format, has, after `content <hash>`, one part `; rows <parent> <id>=<hash>,<id>=<hash>`, where `<parent>` is the relative path the whole-parent part uses, and the ids are listed in the order of the parent. A row's hash is the hash of its node in the graph. A row names another when its text holds that id and the document defines it; follow the names until no new row is added. `drift.ts` loads `graph.ts` when it needs it, as `check.ts` does, because `graph.ts` imports `drift.ts`. A spec that rests on no document, or a document that is not a spec, keeps the whole-parent record.

## Done when
`bun test test/drift.test.ts`

## Out of scope
Reading the record (SPEC-13-2), clear (SPEC-13-3), the changes report, the rewrite of old records and the skill. An FRD, TP or UX document: it keeps the whole-parent hash (D-49).

## Open questions
None.
