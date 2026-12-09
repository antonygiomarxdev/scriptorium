# SPEC-14-4: Status, impact and independent specs read the list from format 6

Status: Approved (2026-12-04)
Approval: content celfolSsWWms; rows ../frd/FRD-14-where-tests-live.md FR-CHAIN-14-3=257JAI9M4Ite,FR-CHAIN-14-4=2UZktPJVVR5D,FR-CHAIN-14-5=pNXrQ9KGFmIE,FR-CHAIN-14-6=ioSbtUXevDoo,RULE-3=dD4EcEVli4eN,EX-11=5iY0H5sq1mdH,EX-12=RPkLxysSg7j4
Rests on: ../frd/FRD-14-where-tests-live.md
Blocked by: none

## Summary

The graph that status, impact and independent specs build reads the tags from the list of test files at format 6 or later, so a spec whose rows are tagged in a nested folder is built; below format 6 it reads the root test folder as before. It answers REQ-47 LD-2 (D-56), after SPEC-14-3.

Last change: 2026-12-04, first draft

One spec is one agent run: at most 80 lines, 3 files and one done command. Too big: split it into another spec, never add context. A spec decides nothing new.

## Rows

| EX-11 | RULE-3 | positive | The project is pinned to format 6, and every row an approved spec quotes is tagged only in apps/x/test/a.test.ts | status runs | the spec is built |
| EX-12 | RULE-3 | boundary | The same, and the project is pinned to format 5 | status runs | the spec is not built |

## Files
| Path | Create or change | Holds |
|---|---|---|
| `scripts/check.ts` | Change | The three `buildGraph` calls of status, impact and independent specs take `testFiles(root, readFormat(root) >= 6)` (EX-11, EX-12) |
| `test/check.test.ts` | Change | The EX-11 and EX-12 tests, each on a small chain in a temporary folder (EX-11, EX-12) |

## Reuses
- `testFiles`, the list SPEC-14-1 creates, `scripts/format.ts` `readFormat`, and the same expression as SPEC-14-3.
- `scripts/graph.ts` `buildGraph`: it already takes a list of paths for the tags; no change.
- Precedent: the built-spec tests of SPEC-01-2 in `test/check.test.ts`.

## Tests first
EX-11, EX-12, written before the code, without it in view. EX-11 fails before the build because the graph reads only `root/test` and the spec is not built; EX-12 passes before and after and holds the old reading.

## Build
In `check.ts`, replace `[join(root, "test")].filter(existsSync)` in the calls that build the graph, for status, impact and independent, by one `const tests = testFiles(root, readFormat(root) >= 6)` per run, handed to each call.

## Done when
`bun test test/check.test.ts`

## Out of scope
Trace (SPEC-14-3), the hook (SPEC-14-5) and migrate (SPEC-14-6).

## Open questions
None.
