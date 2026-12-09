# SPEC-01-7: The gate computes the chain once per run

Status: Approved (2026-12-03)
Approval: content GFU3IbUVUH-B; rests on ../../requests/REQ-45-gate-computes-once.md G86jRbR0hj4L
Rests on: ../../requests/REQ-45-gate-computes-once.md
Blocked by: none

## Summary

`gateFile` takes the chain state and the drift report as a value built once per run, and `driftReport` reads the chain once. `pre-commit.ts` builds the state once for all staged files; the per-edit hook still builds it once per call. Verdicts do not change. It answers REQ-45.

Last change: 2026-12-03, first draft

One spec is one agent run: at most 80 lines, 3 files and one done command. Too big: split it into another spec, never add context. A spec decides nothing new.

## Rows

- LD-1: a gate run computes the chain state and the drift report once and reuses them for every staged file. Every existing verdict stays identical.
- LD-2: a gate run over N files calls `chainStatus` and `driftReport` a number of times that does not depend on N. The test counts calls and does not measure time.
- LD-3: `driftReport` reads the chain once, not once per approved document.

## Files
| Path | Create or change | Holds |
|---|---|---|
| `scripts/drift.ts` | Change | `parents` takes the documents as an optional argument and `driftReport` reads `chainStatus` once and passes them (LD-3) |
| `scripts/gate.ts` | Change | An exported `chainState(root)` that returns the documents and the drifted paths, and `gateFile(root, file, state = chainState(root))` that uses it (LD-1, LD-2) |
| `scripts/pre-commit.ts` | Change | Builds `chainState(top)` once before the staged files and passes it to every `gateFile` call (LD-1, LD-2) |

## Reuses
- `scripts/gate.ts` `gateFile`: the loop over documents stays as it is; only where its inputs come from changes.
- `scripts/drift.ts` `driftReport`, `parents`: kept, with the same results.
- `test/gate.test.ts`: its cases are the check that verdicts do not change (LD-1).
- Precedent: SPEC-01-6-release-on-every-merge.md, a small spec on this chain.

## Tests first
LD-1, LD-2, LD-3, written before the code, without it in view. The existing cases of `test/gate.test.ts` stay and pass unchanged. A new test runs `gateFile` over several files with one state and compares each verdict with the one a call without a state gives (LD-1). One counts calls of `chainStatus` and `driftReport` for 1 file and for 20 and expects the same number (LD-2), and one counts `chainStatus` calls in `driftReport` over a chain of several approved documents and expects 1 (LD-3). It counts calls, never time, and puts no counter in production code.

## Build
`parents(docPath, root, docs = chainStatus(root).docs)`; `driftReport` reads `chainStatus(root)` once and passes `docs`. `chainState(root)` returns `{ docs, drifted }`, `drifted` being the set `gateFile` builds today. `gateFile(root, file, state = chainState(root))` reads `docs` and `drifted` from it. No module-level memo: the tests change documents between calls on one root, and the per-edit hook is one process per edit.

## Done when
`bun test test/gate.test.ts test/drift.test.ts`

## Out of scope
A cache across runs (REQ-45 LD-4). Reading each document's text once into the state, and caching `scanTags` per root: not measured, a later spec if they show. `runDocChecks`, `runStatus` and `runTrace`.

## Open questions
None.
