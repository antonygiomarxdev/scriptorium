# REQ-41: trace prints PASS on a built slice whose examples have no test

Status: Accepted

## Summary

On a slice built from approved specs, `check.ts trace` printed `PASS trace` while 19 of 70 examples had no `covers` tag. D-37 keeps an untagged row pending until a started spec quotes it, and specs quote RULE rows, not EX rows, so those examples are never started and a note never fails. This is a defect: take it through the short path of the fix skill. Issue #22.

Last change: 2026-12-03, accepted by the owner, LD-1 and LD-3; LD-2 rejected (D-42)

## Who asked and when
An adopting project, reported in issue #22, 2026-12-03.

## What they said
> (Paraphrased.) The slice was fully built and trace said PASS, yet many examples had no test. An independent run from the FRD alone then found two bugs in rows with weak or no coverage.

## The problem behind it
D-37: an example of an approved FRD with no covers tag and no waiver is pending, a NOTE, and fails only when an Approved spec that rests on that FRD quotes it and is started. Specs quote the RULE rows, so an EX row that proves a rule is quoted by no spec and stays pending after every spec is built. trace is meant to tell the owner that every example of what was built has a test.

## Evidence
Issue #22: format 5, 43 approved specs, an FRD with 70 examples, 51 with a `// covers: <slice>/FRD-01/EX-n` tag, `PASS trace`, the rest `NOTE pending: ... not built yet: no started Approved spec quotes it`. Replay: count the `FRD-01/EX-n` ids in the FRD, count the distinct `covers:` tags in the tests, run `check.ts trace`; it passes with the difference as notes.

## Decision
Accepted, owner 2026-12-03, D-42, which amends D-37. Short path (fix skill): the failing example goes into FRD-01 and one small spec builds it. The owner took LD-1 and LD-3 and rejected LD-2.
- LD-1: when every spec resting on an FRD is built, or the slice is marked built, a pending row of that FRD is a FAIL.
- LD-2: rejected. The spec check would require a spec to quote the EX rows that prove its RULE rows. LD-1 closes the gap where it matters, at built, and LD-2 would make every spec quote every example it proves, against the small specs of REQ-1.
- LD-3: `check.ts trace --report` prints a table of FRD id to test file and the count of untagged rows per FRD, for the agent and the reviewer to paste into the report.

D-42 is the owner's decision row for the change to D-37. Related: [REQ-32](REQ-32-a-built-spec-says-it-is-built.md) computes built from the covers tags.
