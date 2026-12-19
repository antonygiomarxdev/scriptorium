# SPEC-01-11: Fingerprints and the graph build fast

Status: Approved (2026-12-04)
Approval: content 6FnXqlNE3qbi; rows ../frd/FRD-01-drift-trace-history.md FR-CHAIN-01-1=o_3W446UVQQS,FR-CHAIN-01-22=HqBAbTMkdoYw,FR-CHAIN-01-23=FGIUONpOvIIt,RULE-1=IyEpvEsY5WjE,RULE-12=GHr71KmOD7Kg,EX-59=ukViuAkGXuNB,EX-60=-lfV7j66WoZU
Rests on: ../frd/FRD-01-drift-trace-history.md
Fix of: REQ-46
Blocked by: none

## Summary

A fix: `buildGraph` fingerprints every code and test file with a normalizer that looks up three header lines for every line, which is quadratic, and reads each such file again for each spec that names it. Trace and the gate got 3 to 4 times slower. The three lookups move out of the loop and the graph reads each file once. Fingerprints and verdicts do not change. It answers the diagnosis of 2026-12-04 on REQ-46 (D-52).

Last change: 2026-12-04, first draft

One spec is one agent run: at most 80 lines, 3 files and one done command. Too big: split it into another spec, never add context. A spec decides nothing new.

## Rows

| EX-59 | RULE-1 | boundary | A text of 20,000 lines whose header holds a Links, a Status and an Approval line | its fingerprint is computed | it finishes in under 2 s on the CI runner and equals the fingerprint the same text gave before the speed fix, whatever the text |
| EX-60 | RULE-12 | boundary | A code file that three specs name in their Files tables | the graph is built | the file is read once |

## Files
| Path | Create or change | Holds |
|---|---|---|
| `scripts/drift.ts` | Change | `normalizeV1` computes the indexes of the Links, Status and Approval header lines once, in a `Set`, before its filter (EX-59) |
| `scripts/graph.ts` | Change | One `Map` of file text per `buildGraph` call, used for the files specs name and for the tests (EX-60) |
| `test/drift.test.ts` | Change | The EX-59 tests: the 20,000-line bound, and a seeded loop that compares the new `normalizeV1` and `fingerprint` with a frozen copy of the old function kept in the test (EX-59) |
| `test/graph.test.ts` | Change | The EX-60 test: it counts reads of a file three specs name, in a project copied to a temporary folder (EX-60) |

## Reuses
- `scripts/drift.ts` `normalizeV1`, `linksLine`, `headerLine`: the same lookups, called once.
- `scripts/graph.ts` `buildGraph`: the loops over names edges and tags stay; only where the text comes from changes.
- Precedent: SPEC-01-7-gate-computes-chain-once.md, a speed fix that keeps every verdict and counts calls.

## Tests first
EX-59, EX-60, written before the code, without it in view. EX-59 has two tests. The bound test fails before the fix, since the quadratic loop on 20,000 lines is slower than 2 s. The differential test passes before and after: it guards the behavior, and the frozen old function in the test is an oracle outside the new code. Each test asserts something and carries `covers: chain/FRD-01/EX-59`, and the loop also `property: chain/FRD-01/EX-59`, a seeded `bun:test` loop with no new dependency and no shrinking. EX-60 fails before the fix because the file is read once per spec.

## Build
Before the filter: `const skip = new Set([linksLine(all), headerLine(all, STATUS), headerLine(all, APPROVAL)])`, over the full lines array, and the filter tests `skip.has(i)`. In `buildGraph`, `const text = (p) => cache.get(p) ?? (cache.set(p, read(p)), cache.get(p)!)` over a per-call `Map`. Measured before and after on this repository, warm, three runs: `buildGraph` 2100 to 220-260 ms (fingerprints 1750 to 40 ms); `check.ts trace` 2592-3036 to 902-976 ms (main 667-786); `chainState` 2559-2733 to 337-385 ms (main 569-836). Fingerprints of 330 files, old against new: 0 differences. The bound of EX-59 is a timing test, as QC-2 is; D-50's count of calls cannot see a loop inside one function.

## Done when
`bun test test/drift.test.ts test/graph.test.ts`

## Out of scope
Hashing rows and files lazily, only when a consumer asks: trace and the gate pay about 200 ms for hashes they do not read, and the gate is already faster than main. A cache across runs (D-50).

## Open questions
None.
