# REQ-45: The pre-commit gate computes the chain once per run

Status: Accepted

## Summary

The pre-commit gate rebuilds the whole chain picture for every staged file, so a commit of 163 files took about 20 minutes in an adopting project. Compute the chain state and the drift report once per run and reuse them for every file, with the verdicts unchanged. A cache across runs is out of scope until measured after this fix.

Last change: 2026-12-03, accepted by the owner (D-50)

## Who asked and when
The owner, 2026-12-03, reporting what an adopting project saw on a large commit.

## What they said
> (Paraphrased.) The pre-commit check took about 20 minutes on a commit of 163 files, and there is no reason to check again what has not changed. This must be fixed.

## The problem behind it
`pre-commit.ts` calls `gateFile` once per staged file, and each call rebuilds `chainStatus` and `driftReport` from disk (scripts/gate.ts:42-47). `driftReport` also scans the chain once per document, through `parents` (scripts/drift.ts:66, 135). The cost is O(files x docs x docs). Nothing in the rebuilt state depends on the file being checked.

## Evidence
Measured on a copy of this repository with 145 documents, nothing in the real repository touched: 4.3 s per file, linear in files, so about 12 minutes for 163 files; the adopting project's 20 minutes is the same shape. With both hoisted: 163 files in about 3 s, the first call 0.6 s and about 15 ms per file after, and the verdicts of 26 files, 23 allowed and 3 refused, identical. Not measured: the adopting project's own documents, and `runDocChecks`, `runStatus` and `runTrace`, which run per staged document and not per code file.

## Decision
Accepted, owner 2026-12-03, D-50. Ahead of REQ-38 in the build order. A refactor with no change in behavior: the ops skill, one small spec.
- LD-1: a gate run computes the chain state and the drift report once and reuses them for every staged file. Every existing verdict stays identical.
- LD-2: a gate run over N files calls `chainStatus` and `driftReport` a number of times that does not depend on N. The test counts calls and does not measure time.
- LD-3: `driftReport` reads the chain once, not once per approved document.
- LD-4: out of scope: a cache across runs, like a lint cache, until measured on the adopting project after this fix.

The state is passed to `gateFile`, not kept in the module: the existing tests change documents between calls on one root, and a module-level memo would show them stale data.
