# REQ-40: Coverage of a parent before the build, and a refine flow that holds on it

Status: Accepted

## Summary

`check.ts trace` proves that every id has a test, but only after the build. Before it, nothing checks that the specs of one parent together build every id. Add `check.ts coverage <parent>`, and a refine flow that runs from an approved TP to an approvable spec set and does not reach the owner while coverage fails. Issue #20.

Last change: 2026-12-03, accepted by the owner (D-45)

## Who asked and when
An adopting project, reported in issue #20, 2026-12-03.

## What they said
> (Paraphrased.) About 170 specs passed five rounds of review and went to the owner. Then a one-off script found ids no spec quotes. Review checks that a spec can be built, not that the set builds everything.

## The problem behind it
The spec skill says the specs of one parent together cover every id and points to `trace`, which reads `covers:` tags in test files and so runs only after the build. Before the build there is no check.

## Evidence
Issue #20: in a monorepo, about 170 specs passed five review rounds; the script then found a main positive example of one FRD, six quality criteria of another, and thirteen functional requirements of a third, quoted by no spec.

## Decision
Accepted as written, owner 2026-12-03, D-45.
- LD-1: `check.ts coverage <parent>` for an FRD, TP or UX lists every id it defines and the specs whose Rows quote it and whose Tests first names it. It fails on an id with no spec, unless the row says n/a or names a CHECKS row or a by-hand line.
- LD-2: a `refine` skill runs split, write, spec review rounds, coverage, then asks the owner for one yes on the set. Coverage runs again after every fix round, because fixes add and delete specs. It does not reach the owner while coverage fails.
- LD-3: the spec skill's Split step points to `check.ts coverage`, not `trace`, for the pre-build proof.

Acceptance: it fails on a parent whose EX-n is quoted by no spec and passes once a spec quotes and tests it.

Related: [REQ-30](REQ-30-visual-draft-before-documents.md) puts a visual draft, refined until the owner says OK, before the documents; the refine flow here starts after that, from an approved TP.
