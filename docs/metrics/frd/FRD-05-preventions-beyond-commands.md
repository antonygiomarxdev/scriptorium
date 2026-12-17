# FRD-05: Preventions beyond commands, and causes left to judgment

Status: Approved (2026-12-17)
Approval: content uDArnutAnZ6s; rests on ../PRD.md Lww96P-ZTNOZ

## Summary

A cause's prevention may now be any check that refuses the failure, with a replay: a command, a gate or hook stage, or a baseline ratchet, a count kept in a file that may only fall. A cause that no tool can catch is written `judgment: <why no tool catches it>`: it passes the rework check, stays in the log and is listed by status as open by judgment, so it no longer blocks the format pin. A ratchet prevention also keeps the open findings of its cause in the log and lists them as open by ratchet. An empty or `none` prevention still fails as before.

Last change: 2026-12-16, a ratchet prevention keeps the open findings of its cause in the log and lists them as a note (REQ-54, D-62)

One feature of the [metrics PRD](../PRD.md). No technology names. Every row has an id; tests, specs and review findings cite the ids.

## Why
[REQ-48](../../requests/REQ-48-reach-own-format.md), accepted with D-58: the format 3 rework rule accepts only a checks command with a replay, most causes are judgment calls, and no project, this one included, could reach format 3. It widens RULE-3 of [FRD-01](FRD-01-rework-queue.md) and leaves its other rules as they are; the verdicts of [FRD-04](FRD-04-prevention-verdict.md) apply to every kind of prevention.

## Requirements covered
R-METRICS-2, R-METRICS-3.

## Behavior

| ID | Pattern | Requirement |
|---|---|---|
| FR-METRICS-05-1 | always | A prevention shall be a row of the project's checks whose Kind is command, gate, hook or ratchet, with a command and a replay; a checks table with no Kind column shall be read as all commands. |
| FR-METRICS-05-2 | IF | IF a checks row a prevention names has a Kind that is not command, gate, hook or ratchet THEN status shall fail and name the cause, the row and the kind. |
| FR-METRICS-05-3 | IF | IF a ratchet row a prevention names has no Baseline file, or its file does not exist, or the file does not hold one whole number THEN status shall fail and name the cause, the row and the file. |
| FR-METRICS-05-4 | IF | IF a cause's prevention reads "judgment:" followed by a reason THEN the rework check shall pass the cause whatever its open findings, keep its findings in the log, and status shall print "C-n open by judgment (N findings): <reason>". |
| FR-METRICS-05-5 | IF | IF a cause's prevention reads "judgment:" with no reason after it THEN the rework check shall treat it as no prevention. |
| FR-METRICS-05-6 | WHEN | WHEN the rework report runs, it shall print no verdict line for a cause left to judgment. |
| FR-METRICS-05-7 | WHERE | WHERE a project is pinned below format 3, the failures of this FRD shall print as warnings and pass, as the rest of the rework check does. |
| FR-METRICS-05-8 | IF | IF a cause's prevention is a proven checks row of kind ratchet THEN the rework check shall pass the cause whatever its open findings, keep them in the log, and status shall print "C-n ratchet (N findings): CHECK-x". |

## Rules and examples

| Rule | Text | Covers |
|---|---|---|
| RULE-1 | A prevention is any check that refuses the failure and has a replay: a command, a gate or hook stage, or a ratchet whose baseline may only fall. | FR-METRICS-05-1, FR-METRICS-05-2, FR-METRICS-05-3 |
| RULE-2 | A cause no tool catches says why, stays open and visible, and blocks nothing; saying nothing still blocks. | FR-METRICS-05-4, FR-METRICS-05-5, FR-METRICS-05-6 |
| RULE-3 | These rules belong to format 3, with the rest of the rework check. | FR-METRICS-05-7 |
| RULE-4 | A ratchet keeps the open findings of its cause in the log and lists them as a note. | FR-METRICS-05-8 |

| Example | Rule | Kind | Given | When | Then |
|---|---|---|---|---|---|
| EX-1 | RULE-1 | positive | C-15 names CHECK-3, a checks row of Kind ratchet with a command, a replay and the Baseline file docs/metrics/paths-baseline.txt holding 584, and C-15 has no open finding | status runs | it passes |
| EX-2 | RULE-1 | positive | C-3 names CHECK-4, a checks row of Kind gate with a command and a replay, and C-3 has no open finding | status runs | it passes |
| EX-3 | RULE-1 | boundary | The checks table has no Kind column, and C-3 names CHECK-4, which has a command and a replay | status runs | it passes, reading CHECK-4 as a command |
| EX-4 | RULE-1 | negative | C-3 names CHECK-4, whose Kind is "review" | status runs | it fails with "C-3: prevention CHECK-4 has kind review, not command, gate, hook or ratchet" |
| EX-5 | RULE-1 | negative | C-15 names CHECK-3, a ratchet whose Baseline file docs/metrics/paths-baseline.txt does not exist | status runs | it fails with "C-15: ratchet CHECK-3: docs/metrics/paths-baseline.txt does not exist" |
| EX-6 | RULE-1 | negative | The same ratchet, and the file holds "about 584" | status runs | it fails with "C-15: ratchet CHECK-3: docs/metrics/paths-baseline.txt does not hold one whole number" |
| EX-7 | RULE-1 | negative | C-3 names CHECK-4, of Kind hook, with a command and no replay | status runs | it fails with "C-3: prevention CHECK-4 has no replay" |
| EX-8 | RULE-2 | positive | C-6, step Lead, has 5 open findings and the prevention "judgment: the lead's own text has no source a tool can read" | status runs | it passes and prints "C-6 open by judgment (5 findings): the lead's own text has no source a tool can read" |
| EX-9 | RULE-2 | negative | C-6 has 5 open findings, R-18, R-42, R-67, R-79 and R-97, and the prevention "judgment:" with nothing after it | status runs | it fails with "C-6 (Lead) found 5 times with no prevention: R-18, R-42, R-67, R-79, R-97" |
| EX-10 | RULE-2 | negative | The same findings and the prevention "none" | status runs | it fails with the same line |
| EX-11 | RULE-2 | boundary | C-6 has 1 open finding and a judgment prevention with a reason | status runs | it passes and prints "C-6 open by judgment (1 findings): " followed by the reason |
| EX-12 | RULE-2 | boundary | C-6 has a judgment prevention with a reason and findings dated before and after the day it was written | status runs | it says neither "did not prevent" nor "remove it from the log" for any of them |
| EX-13 | RULE-2 | positive | C-1 names CHECK-9 with the counts of FRD-04 EX-4, and C-6 has a judgment prevention | the rework report runs | it prints the verdict line of C-1 and no verdict line for C-6 |
| EX-14 | RULE-3 | boundary | The project is pinned to format 2, and C-15 names a ratchet whose Baseline file does not exist | status runs | it passes and prints the failure as a warning |
| EX-15 | RULE-3 | positive | The project is pinned to format 3, every cause with 2 or more open findings has a judgment prevention with a reason, and no other cause has a prevention | status runs | it passes |
| EX-16 | RULE-4 | positive | C-15 names CHECK-3, a checks row of Kind ratchet with a command, a replay and the Baseline file docs/metrics/paths-baseline.txt holding 584, and C-15 has 2 open findings | status runs | it passes and prints "C-15 ratchet (2 findings): CHECK-3" |
| EX-17 | RULE-4 | negative | C-15 names a ratchet whose Baseline file docs/metrics/paths-baseline.txt does not exist, and C-15 has 2 open findings | status runs | it fails with "C-15: ratchet CHECK-3: docs/metrics/paths-baseline.txt does not exist" |

## Decision table
The rework check for one cause, widening the table of FRD-01. The first row that matches wins.

| ID | Prevention cell | Open findings | Result |
|---|---|---|---|
| DT-1 | none, empty, or "judgment:" with no reason | 0 or 1 | Pass |
| DT-2 | none, empty, or "judgment:" with no reason | 2 or more | Fail: repeated with no prevention |
| DT-3 | "judgment:" with a reason | any | Pass, printed as open by judgment |
| DT-4 | a checks row that is missing, has no replay, has an unknown kind, or is a ratchet with no readable baseline | any | Fail: unproven prevention |
| DT-5 | a proven checks row of kind command, gate or hook | any | As FRD-01 DT-4 to DT-6 |
| DT-6 | a proven checks row of kind ratchet | any | Pass, printed as open by ratchet |

## States
n/a: the check reads the queue and the checks on each run and stores nothing.

## Invariants
n/a: the repository keeps no invariants register yet; the rules are covered by the examples.

## Quality criteria

| ID | Characteristic (ISO/IEC 25010) | Criterion |
|---|---|---|
| QC-1 | Functional suitability | All 17 examples pass in the test run: 17 of 17, and the scan reports 0 uncovered examples of this FRD. |
| QC-2 | Performance efficiency | n/a: it reads one more file per ratchet the queue names. |
| QC-3 | Compatibility | A checks table written before this FRD, with no Kind column, gives the same verdicts as before, asserted in EX-3. |
| QC-4 | Interaction capability | Every failure names the cause, the checks row and what is wrong, asserted in EX-4, EX-5 and EX-6. |
| QC-5 | Reliability | n/a: a wrong result only fails a check. |
| QC-6 | Security | n/a: it reads files inside the project only, and runs no command. |
| QC-7 | Maintainability | The scan reports 0 dead tags and 0 uncovered examples for this FRD at approval. |
| QC-8 | Flexibility | The four kinds are fixed here; another kind needs an owner decision. |
| QC-9 | Safety | n/a: endangers nobody. |

## Cross-cutting
n/a: the repository keeps no cross-cutting register yet.

## Information
Reads: the causes and findings of docs/metrics/rework.md; the Kind, Command, Replay and Baseline cells of the project's checks; each baseline file a ratchet names; the pin. Keeps nothing.

## Open questions
None.

## Acceptance criteria
Generated from the examples, decision table and states; never edited by hand.

- **AC-1** (EX-1): Given C-15 names CHECK-3, a checks row of Kind ratchet with a command, a replay and the Baseline file docs/metrics/paths-baseline.txt holding 584, and C-15 has no open finding, when status runs, then it passes.
- **AC-2** (EX-2): Given C-3 names CHECK-4, a checks row of Kind gate with a command and a replay, and C-3 has no open finding, when status runs, then it passes.
- **AC-3** (EX-3): Given The checks table has no Kind column, and C-3 names CHECK-4, which has a command and a replay, when status runs, then it passes, reading CHECK-4 as a command.
- **AC-4** (EX-4): Given C-3 names CHECK-4, whose Kind is "review", when status runs, then it fails with "C-3: prevention CHECK-4 has kind review, not command, gate, hook or ratchet".
- **AC-5** (EX-5): Given C-15 names CHECK-3, a ratchet whose Baseline file docs/metrics/paths-baseline.txt does not exist, when status runs, then it fails with "C-15: ratchet CHECK-3: docs/metrics/paths-baseline.txt does not exist".
- **AC-6** (EX-6): Given The same ratchet, and the file holds "about 584", when status runs, then it fails with "C-15: ratchet CHECK-3: docs/metrics/paths-baseline.txt does not hold one whole number".
- **AC-7** (EX-7): Given C-3 names CHECK-4, of Kind hook, with a command and no replay, when status runs, then it fails with "C-3: prevention CHECK-4 has no replay".
- **AC-8** (EX-8): Given C-6, step Lead, has 5 open findings and the prevention "judgment: the lead's own text has no source a tool can read", when status runs, then it passes and prints "C-6 open by judgment (5 findings): the lead's own text has no source a tool can read".
- **AC-9** (EX-9): Given C-6 has 5 open findings, R-18, R-42, R-67, R-79 and R-97, and the prevention "judgment:" with nothing after it, when status runs, then it fails with "C-6 (Lead) found 5 times with no prevention: R-18, R-42, R-67, R-79, R-97".
- **AC-10** (EX-10): Given The same findings and the prevention "none", when status runs, then it fails with the same line.
- **AC-11** (EX-11): Given C-6 has 1 open finding and a judgment prevention with a reason, when status runs, then it passes and prints "C-6 open by judgment (1 findings): " followed by the reason.
- **AC-12** (EX-12): Given C-6 has a judgment prevention with a reason and findings dated before and after the day it was written, when status runs, then it says neither "did not prevent" nor "remove it from the log" for any of them.
- **AC-13** (EX-13): Given C-1 names CHECK-9 with the counts of FRD-04 EX-4, and C-6 has a judgment prevention, when the rework report runs, then it prints the verdict line of C-1 and no verdict line for C-6.
- **AC-14** (EX-14): Given The project is pinned to format 2, and C-15 names a ratchet whose Baseline file does not exist, when status runs, then it passes and prints the failure as a warning.
- **AC-15** (EX-15): Given The project is pinned to format 3, every cause with 2 or more open findings has a judgment prevention with a reason, and no other cause has a prevention, when status runs, then it passes.
- **AC-16** (DT-1): Given a cause whose prevention is none, empty, or "judgment:" with no reason and 0 or 1 open findings, when the rework check runs, then it passes.
- **AC-17** (DT-2): Given a cause whose prevention is none, empty, or "judgment:" with no reason and 2 or more open findings, when the rework check runs, then it fails: repeated with no prevention.
- **AC-18** (DT-3): Given a cause whose prevention is "judgment:" with a reason, when the rework check runs, then it passes and is printed as open by judgment.
- **AC-19** (DT-4): Given a cause whose prevention is a checks row that is missing, has no replay, has an unknown kind, or is a ratchet with no readable baseline, when the rework check runs, then it fails: unproven prevention.
- **AC-20** (DT-5): Given a cause whose prevention is a proven checks row of kind command, gate or hook, when the rework check runs, then it follows FRD-01 DT-4 to DT-6.
- **AC-21** (EX-16): Given C-15 names CHECK-3, a checks row of Kind ratchet with a command, a replay and the Baseline file docs/metrics/paths-baseline.txt holding 584, and C-15 has 2 open findings, when status runs, then it passes and prints "C-15 ratchet (2 findings): CHECK-3".
- **AC-22** (EX-17): Given C-15 names a ratchet whose Baseline file docs/metrics/paths-baseline.txt does not exist, and C-15 has 2 open findings, when status runs, then it fails with "C-15: ratchet CHECK-3: docs/metrics/paths-baseline.txt does not exist".
- **AC-23** (DT-6): Given a cause whose prevention is a proven checks row of kind ratchet, when the rework check runs, then it passes and is printed as open by ratchet.
