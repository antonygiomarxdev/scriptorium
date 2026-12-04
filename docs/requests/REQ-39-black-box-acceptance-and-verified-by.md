# REQ-39: A black-box acceptance suite, and how each QC is verified

Status: Accepted

## Summary

Spec tests live next to the code's internals and are rewritten when it is restructured, so they stop being the safety net. Quality criteria that cannot be automated are silently dropped. Give the chain a convention for a black-box acceptance suite tagged with FRD ids, and a `Verified by:` value on every QC row: `test`, `deploy` or `manual`. Issue #23.

Last change: 2026-12-03, accepted by the owner, as format 7 (D-47)

## Who asked and when
An adopting project, reported in issue #23, 2026-12-03.

## What they said
> (Paraphrased.) An independent tester wrote acceptance tests from the FRD alone and found bugs the spec tests missed. Nothing in the chain asked for that suite, or said how a QC like a response time is checked.

## The problem behind it
Two gaps. (1) No place, author or CI rule for an acceptance layer that calls only the public interface and survives a refactor. (2) A QC such as "p95 under 2.5 s" or "a new user publishes in under 10 minutes" has no test, and nothing records how it is verified, so it is dropped.

## Evidence
Issue #23: on one slice, an independent tester wrote 136 acceptance tests from the FRD alone (67 of 70 examples, plus 3 QCs), found 2 real bugs and 1 missing feature, and moved 3 examples and 4 QCs to a manual list. No check asked for any of it.

## Decision
Accepted, owner 2026-12-03, D-47, with LD-4 added:
- LD-1: each QC row of an FRD carries `Verified by:` with one of `test`, `deploy`, `manual`; `check.ts frd` fails a row without it.
- LD-2: `docs/<slice>/acceptance-coverage.md` (id to test) and `acceptance-manual.md` (the manual and deploy list, with the protocol); `check.ts` checks they exist when the slice has FRDs with QC rows.
- LD-3: the acceptance suite may run in its own test project and break a "tests live in X" rule on purpose, recorded as a decision.
- LD-4: the `Verified by: test|deploy|manual` row is a format change; it ships as format 7, and a project's pin moves to it when its FRDs carry the value.

Related: [REQ-38](REQ-38-tests-that-hunt-counterexamples.md) adds generated-input tests; this request adds the public-interface layer.
