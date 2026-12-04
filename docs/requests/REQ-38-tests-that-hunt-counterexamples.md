# REQ-38: Tests that hunt counterexamples

Status: Accepted

## Summary

A fixed bug leaves one failing example, which proves that exact case and nothing near it. Make two things default practice. First, every fixed bug leaves a property test that generalizes its example, and a check fails a closed fix whose spec has no test with `covers`. Second, an invariant pass: find the invariants the code assumes, write them as INVARIANTS rows, and attack each with a property test that either holds or yields a counterexample. Formal proof is out of scope. Two disciplines go with them: a test whose expected value is computed the way the code computes it is refused, and a fix starts from one fast command that reproduces the symptom and ends with the regression test watched failing.

Last change: 2026-12-03, accepted by the owner (D-43)

## Who asked and when
The owner, 2026-12-03, from a post the owner wants applied as default practice.

## What they said
> (Paraphrased.) Tests should hunt for counterexamples, not only confirm the cases we thought of. Make that the default, for bug fixes and for the invariants of the code.

## The problem behind it
The fix skill ends with a failing EX that now passes. A neighbor of that input can still fail, and the next report is the same bug in another shape. The invariant skill records invariants but nothing attacks them, so a row can be false for months.

## Evidence
One owner request. Here: skills/fix and skills/invariant hold the two steps; docs/INVARIANTS rows in an adopting project have no test that tries to break them. Unknown: how many closed fixes would have been caught by a generalizing test.

## Decision
Accepted, owner 2026-12-03, D-43. LD-1 to LD-4 as written; LD-5 stays out of scope.
- LD-1: the fix skill requires, besides the failing EX, one property test that generalizes it; a check fails a closed fix whose spec has no test with a `covers` tag.
- LD-2: the invariant skill gains a pass that finds assumed invariants, writes them as INVARIANTS rows, and attacks each with a property test.
- LD-3: a test whose expected value is computed the way the code computes it passes by construction, and the tester and the reviewer refuse it. Expected values come from outside the code: known literals or the FRD example. Source: skills/engineering/tdd in [mattpocock/skills](https://github.com/mattpocock/skills) (MIT), shared by the owner 2026-12-03.
- LD-4: the fix skill first builds one fast command that reproduces the exact symptom and fails. It then ranks three to five causes, each with a prediction, tests them one variable at a time, and ends with the regression test watched failing. Source: skills/engineering/diagnosing-bugs in the same repository.
- LD-5: out of scope: performance budgets, formal proof, and a pruning pass. The pruning pass comes later, because the list of surviving mutants in issue #19 shows which code no test protects.

Related, not duplicated: [REQ-37](REQ-37-near-misses-for-c1.md) holds FRD rules to their qualifiers by a table and runs no code; this request runs generated inputs against built code. [REQ-36](REQ-36-a-verdict-for-every-prevention.md) would report whether this prevention lowered rework. [REQ-42](REQ-42-two-axis-review.md) names the spec reviewer who refuses the tests of LD-3.

Skills touched: `fix`, `invariant`.
