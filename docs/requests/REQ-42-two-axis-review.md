# REQ-42: Review on two axes, side by side

Status: Accepted

## Summary

One reviewer reads a change against the spec and against the project's standards in one pass, and returns one verdict, so a miss on one axis hides behind the other. Run two independent reviewers in parallel, each with fresh context: one against the spec (missing, extra, wrong), one against the project's standards (CROSS-CUTTING, CHECKS, INVARIANTS and the repository rules). Report the findings side by side and never merge them into one verdict.

Last change: 2026-12-03, accepted by the owner (D-46)

## Who asked and when
The owner, 2026-12-03, after sharing a guide to the open-source agent skills at [mattpocock/skills](https://github.com/mattpocock/skills) (MIT) and agreeing to adopt four of its patterns.

## What they said
> (Paraphrased.) Adopt the patterns that fit; review on two separate axes is one of them.

## The problem behind it
The review skill is closed and cites quoted rows, but one reviewer holds both questions at once. A change that matches its spec exactly can break a standard, and a change that follows every standard can miss a spec row. With one verdict the second kind of failure reads as a pass or is traded against the first.

## Evidence
The source pattern is skills/engineering/code-review in that repository: two reviewers, fresh context, spec axis and standards axis, reported separately. Here: skills/review holds the single closed review. Unknown: how often a returned change failed on only one axis; docs/metrics/rework.md has the causes to count it.

## Decision
Accepted as written, owner 2026-12-03, D-46.
- LD-1: the review runs two reviewers in parallel, each with fresh context and no sight of the other's findings.
- LD-2: the spec reviewer checks the change against the spec's quoted rows: what is missing, what is extra, what is wrong. The standards reviewer checks it against CROSS-CUTTING, CHECKS, INVARIANTS and the repository rules.
- LD-3: findings are reported side by side, one list per axis. A change can pass one axis and fail the other; there is no merged verdict.
- LD-4: each finding still cites a quoted row or a failed gate, and the round cap stays as it is.

Related: [REQ-35](REQ-35-cost-and-a-reviewer-score.md) scores the reviewer, and two axes give two scores; [REQ-38](REQ-38-tests-that-hunt-counterexamples.md) LD-3 has the spec reviewer refuse tests whose expected value is computed the way the code computes it.

Skill touched: `review`.
