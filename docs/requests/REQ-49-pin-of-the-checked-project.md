# REQ-49: A check reads the pin of the project it checks

Status: Accepted

## Summary

The single-document checks of the check script read the format pin of the folder they run from, not of the project that holds the document. Run from this repository, now pinned at 5, they judge a project pinned at 3 by format 4 rules, so the adopted-project fixture fails its TP check in CI. The fix takes the short path: two examples in chain FRD-03 and one small spec.

Last change: 2026-12-10, accepted by the owner (D-59)

## Who asked and when
The CI run of pull request #38 (run 48653297982), 2026-12-10, reported by the lead.

## What they said
> The adopted-project test fails in CI with "Architecture has no Mermaid block". That rule is format 4, and the fixture is pinned at 3; the check took this repository's pin of 5 instead. (The lead's summary of the CI failure.)

## The problem behind it
FR-CHAIN-03-1 says a project's format is read from the config file beside its docs. The status, drift, trace and migrate commands take the project as an argument and do so. The single-document commands (spec, tp, summary, ux, prd, frd, and the failures of excerpt and done) end in `finish`, which reads `readFormat(".")`; the spec command also gates with `readFormat(".")`, and the unknown-pin check reads ".". So the result depends on the folder the command starts from. The tp command already finds the right project for `legacyAdrsThrough`, but not for the pin. The command-line tool hides the bug, because it starts the script from the document's project root (FRD-03 EX-24).

## Evidence
- `test/adopted.test.ts`, chain FRD-09 EX-1: the TP check on `test/fixtures/adopted` (pinned at 3) fails, run from the repository root, since this repository moved to format 5 (4aa6f04).
- `scripts/check.ts` line 776 (`finish`), line 790 (the unknown-pin check) and line 957 (the spec command) read ".".

## Decision
Accepted, owner 2026-12-10, D-59. Short path (fix skill): FRD-03 gets EX-27 and EX-28 as a draft change, and SPEC-03-13 makes every single-document command read the pin of the project that holds its document.
