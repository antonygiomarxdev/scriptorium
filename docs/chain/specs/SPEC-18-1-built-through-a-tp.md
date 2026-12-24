# SPEC-18-1: A spec that quotes an FRD through a TP counts as built

Status: Approved (2026-12-24)
Approval: content lRzLnAISG9Sg; rests on ../tp/TP-18-reviewed-before-approval.md 9u3dxUzxUhXi
Rests on: ../tp/TP-18-reviewed-before-approval.md
Blocked by: none

## Summary

`scripts/graph.ts` looks for the tags of a spec's quoted rows on the FRD those rows come from, not on the document the spec rests on. So a spec that rests on a TP and quotes an FRD is built once its rows are tagged, and `status` no longer calls its rows changed (R-127). First of the specs of TP-18.

Last change: 2026-12-23, gaps of its first reading closed

One spec is one agent run: at most 80 lines, 3 files and one done command. Too big: split it into another spec, never add context. A spec decides nothing new.

## Rows

| B-1 | A spec that quotes an FRD through a TP is built when that FRD's quoted rows are tagged, and `status` gives no false "changed" line for it | `scripts/graph.ts` | none | none |

## Files
| Path | Create or change | Holds |
|---|---|---|
| `scripts/graph.ts` | Change | The field `quoted`, the exported `quotesCovered`, and `builtSpecs`, `notBuilt`, `changedQuotes` and `rested` reading them (B-1) |
| `test/graph-quoted.test.ts` | Create | The cases under Test cases (B-1) |
| `scripts/mutation.ts` | Change | `"test/graph-quoted.test.ts"` added to the list of `"scripts/graph.ts"` in the `MAP` |

The changeset is not in the table and is still added: `.changeset/built-through-a-tp.md`, a patch: a spec that rests on a TP and quotes an FRD counts as built once its rows are tagged, and `status` no longer reports its rows as changed.

## Reuses
- `scripts/graph.ts` `specData`: already reads the Rests on line and the ids of the Rows; the new field is read beside them.
- `scripts/kinds.ts` `kindOf`: says whether a path under docs/ is an FRD.
- `scripts/paths.ts` `fromDoc`: a path written in a document, resolved from that document.
- `scripts/check.ts` `checkSpec`: holds the pattern of the `Quoted from:` line, repeated here as it is.
- Precedent: SPEC-01-10-independent-specs.md, which changed the same functions.

## Tests first
B-1, as the cases below in `test/graph-quoted.test.ts`, written before the code, each under the comment `// covers: chain/TP-18/B-1`. All but the cases marked "today" fail before the build. Expected values are the literals given here.

## Test cases
Each case makes a project in the folder `sub` of a new temporary folder. `PRODUCT.md`, `tp/TP.md`, `chain/PRD.md` and `chain/tp/TP-01-a.md`, all under `sub/docs/`, hold a heading and `Status: Approved (2026-12-24)`. `chain/frd/FRD-01-a.md` holds the same and the rows `| EX-1 | a |` and `| EX-2 | b |`. `chain/specs/SPEC-01-1-a.md` has that status line, then `Rests on: ../tp/TP-01-a.md`, a `## Rows` section with `Quoted from: ../frd/FRD-01-a.md`, a blank line and the same two rows, and a `## Files` table with the row `scripts/a.ts`, Create. `sub/test/a.test.ts` holds a comment `covers: chain/FRD-01/EX-n` for each tagged row. Build the word in two pieces, `"cov" + "ers: "`, or the scan of this repository reads the fixture as real tags. SPEC stands for `docs/chain/specs/SPEC-01-1-a.md`; the graph is `buildGraph(join(top, "sub"), [join(top, "sub", "test")])`.

1. `builtSpecs`: with both rows tagged it holds exactly SPEC; with only EX-1 tagged it is empty (today).
2. `builtSpecs`, no `Quoted from:` line and no tag, still resting on the TP: it holds SPEC, because the rows are quoted from no FRD.
3. `builtSpecs`, `Quoted from: ../frd/FRD-02-b.md`, a file that does not exist, both rows tagged: empty (today).
4. `builtSpecs`, no `Quoted from:` line and `Rests on: ../frd/FRD-01-a.md`: empty with no tag, SPEC with both (today). With `Rests on: ../tp/TP-09-no.md`, which does not exist: empty, whatever the tags (today). With neither line: empty (today).
5. `changedQuotes`, no tag, FRD unchanged: `[]`. With the first FRD row changed to `| EX-1 | z |` and EX-1 tagged: `[{ spec: SPEC, id: "EX-1" }]`, and `rested(graph, SPEC, "EX-1")` is `{ tests: ["test/a.test.ts"], files: ["scripts/a.ts"] }`.
6. As a process, `check.ts status sub` started in `top`, so that the root is a relative path. With the change of case 5 the output holds `WARN sub/docs/chain/specs/SPEC-01-1-a.md: EX-1 changed; tests that tag it: sub/test/a.test.ts; files it names: scripts/a.ts` and not `EX-2 changed`. With no change and no tag it does not hold ` changed;`.
7. What stays (today): with both rows tagged the graph has no edge of kind `quotes`, and the `spec.frd` of SPEC is `""`.
8. `builtSpecs`, `Quoted from: ../frd/FRD-01-A.md`, the wrong case, empty with no tag (today); with both, SPEC, asserted only where that path opens (`existsSync`).

## Build
In `scripts/graph.ts`, and nowhere else but the `MAP` entry:
```ts
// Node: the id of the FRD the Rows quote, "" when they quote from a document that is not an FRD
spec?: { approved: boolean; frd: string; quoted: string; ids: string[]; fix: boolean };
const QUOTED = /^Quoted from:\s*`?([^\s`]+)/m;
export function quotesCovered(g: Pick<Graph, "edges">, spec: Node): boolean;
export function rested(g: Pick<Graph, "nodes" | "edges">, specId: string, rowId: string): { tests: string[]; files: string[] };
```
1. `quoted`: take the path that QUOTED finds in the Rows, else the one on the Rests on line; with neither line, `quoted` is `""`. Resolve it with `fromDoc(d.path, <path>)`. When that file exists, take its spelling on disk instead, since Windows opens a path in another case: `join(dirname(d.path), relative(realpathSync.native(dirname(d.path)), realpathSync.native(<resolved>)))`. When a path of a `Quoted from:` line does not exist, the field is its `idOf`, whatever its kind. Else, when `kindOf(toPosix(relative(join(root, "docs"), <resolved>)))` is `"FRD"`, the field is `idOf(<resolved>)`, else `""`.
2. Trap: a node id keeps the root as it was typed (`examples/larder/docs/...`). Build it with `idOf` from the path of point 1, never from one made absolute with `resolve` or `realpathSync.native` alone: that finds no node when the root is relative.
3. `quotesCovered`: true when `quoted` is `""` or `ids` is empty; else true only when every id has a `covers` edge to `quoted + "#" + id`. An FRD that is not in the graph has no such edge, so it gives false.
4. `builtSpecs`: the approved specs with a `restsOn` edge for which `quotesCovered` is true. `notBuilt`: the approved specs with a `restsOn` edge that are not in it.
5. `changedQuotes` compares each quoted row with the row of `quoted`, not of the parent. `rested` looks for the tests of the row of `quoted`.
6. Correct the comments of the functions that change.

Do not change the `quotes` edges, `rowDeps` or `spec.frd`: the Approval lines already written depend on the first two, and with another `spec.frd` the trace scan would fail untagged rows of specs that rest on a TP. Leave `bun run typecheck` and `bun run format:check` passing.

## Done when
`bun test test/graph-quoted.test.ts --timeout 120000 && bun test test/graph.test.ts test/mutation.test.ts --timeout 120000`

## Out of scope
The version a spec was last approved in (SPEC-18-2). The trace scan and the edit gate, which still do not ask for the tests of a spec that rests on a TP.

## Open questions
None.
