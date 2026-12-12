# FRD-16: A new format's rules wait until Scriptorium reaches the one before

Status: Approved (2026-12-10)
Approval: content lFdrfzMwpgaA; rests on ../PRD.md ml-3mwDvadhP

## Summary

A change that adds the first rule of a new format N fails the continuous-integration check unless this repository is pinned at format N-1 or above, so Scriptorium never ships a rule it is not close enough to meet itself. The check compares the highest format any rule carries in the change with the highest at the last release; the format 6 rules already released stay. A rule of a format that already shipped is not new and passes.

Last change: 2026-12-10, first draft for the owner, answering REQ-48 LD-3 (D-58)

One feature of the [slice PRD](../PRD.md). No technology names. Every row has an id; tests, specs and review findings cite the ids.

## Why
[REQ-48](../../requests/REQ-48-reach-own-format.md), accepted with D-58: the version rose to 0.15.0 while this repository stayed pinned at format 2, the newest format is 5 and rules already ship as format 6. It sits beside [FRD-03](FRD-03-formats-migrate-cli.md), which holds the pin and the migration. A release happens on every merge to the default branch, so the check runs before the merge, on the change.

## Requirements covered
R-CHAIN-31, R-CHAIN-33.

## Behavior

| ID | Pattern | Requirement |
|---|---|---|
| FR-CHAIN-16-1 | always | The highest format of a commit shall always be the highest N of any rule the checks of that commit tag as belonging to format N. |
| FR-CHAIN-16-2 | IF | IF the highest format of a change is above the highest format of the last release tag, and this repository's pin is below that format minus one, THEN the check shall fail, name the format, the pin and the format the pin must reach, and say to migrate first or hold the rule back. |
| FR-CHAIN-16-3 | IF | IF no release tag exists THEN the check shall pass and print "no earlier release". |
| FR-CHAIN-16-4 | always | The continuous-integration workflow shall run this check on every change to the default branch, before the change can be merged. |

## Rules and examples

| Rule | Text | Covers |
|---|---|---|
| RULE-1 | A rule of a new format N waits until this repository is pinned at N-1 or above; the formats already released are not new. | FR-CHAIN-16-1, FR-CHAIN-16-2, FR-CHAIN-16-3 |
| RULE-2 | The check runs before a change reaches the default branch, because every merge releases. | FR-CHAIN-16-4 |

| Example | Rule | Kind | Given | When | Then |
|---|---|---|---|---|---|
| EX-1 | RULE-1 | positive | The last release's highest format is 6, the change's highest is 6, and the pin is 2 | the check runs | it passes: no new format |
| EX-2 | RULE-1 | negative | The last release's highest format is 6, the change adds a rule of format 7, and the pin is 2 | the check runs | it fails with "a rule of format 7 needs this repository pinned at 6 or above; the pin is 2: migrate first or hold the rule back" |
| EX-3 | RULE-1 | boundary | The same, and the pin is 6 | the check runs | it passes |
| EX-4 | RULE-1 | boundary | The same, and the pin is 5 | the check runs | it fails naming format 7, pin 5 and format 6 |
| EX-5 | RULE-1 | boundary | No release tag exists, and the change holds rules of format 6 | the check runs | it passes and prints "no earlier release" |
| EX-6 | RULE-1 | positive | The checks of a commit tag rules as formats 2, 3, 4 and 6 | the highest format of the commit is asked for | it is 6 |
| EX-7 | RULE-2 | positive | The text of the continuous-integration workflow | the text test reads it | it runs the check on every change to the default branch |
| EX-8 | RULE-2 | negative | A copy of the workflow text with the step taken out | the text test reads it | it fails and names the missing step |

## Decision table
n/a: each rule is one condition; the examples cover them.

## States
n/a: nothing here keeps state; the formats are read from the commit and the last release tag.

## Invariants
n/a: the repository keeps no invariants register yet; RULE-1 and RULE-2 are covered by the examples.

## Quality criteria

| ID | Characteristic (ISO/IEC 25010) | Criterion |
|---|---|---|
| QC-1 | Functional suitability | All 8 examples pass in the test run: 8 of 8, and the scan reports 0 uncovered examples of this FRD. |
| QC-2 | Performance efficiency | n/a: it reads the checks' source twice, at the change and at the last release tag. |
| QC-3 | Compatibility | n/a: it reads this repository only; adopting projects are not checked. |
| QC-4 | Interaction capability | The failure names the new format, the pin and the format to reach, asserted in EX-2. |
| QC-5 | Reliability | n/a: a wrong result only fails a check. |
| QC-6 | Security | n/a: it reads files inside the repository only. |
| QC-7 | Maintainability | The scan reports 0 dead tags and 0 uncovered examples for this FRD at approval. |
| QC-8 | Flexibility | n/a: the distance of one format is fixed by D-58. |
| QC-9 | Safety | n/a: endangers nobody. |

## Cross-cutting
n/a: the repository keeps no cross-cutting register yet.

## Information
Reads: the format tags of the checks at the change and at the last release tag, this repository's pin, the continuous-integration workflow.

## Open questions
None.

## Acceptance criteria
Generated from the examples, decision table and states; never edited by hand.

- **AC-1** (EX-1): Given The last release's highest format is 6, the change's highest is 6, and the pin is 2, when the check runs, then it passes: no new format.
- **AC-2** (EX-2): Given The last release's highest format is 6, the change adds a rule of format 7, and the pin is 2, when the check runs, then it fails with "a rule of format 7 needs this repository pinned at 6 or above; the pin is 2: migrate first or hold the rule back".
- **AC-3** (EX-3): Given The same, and the pin is 6, when the check runs, then it passes.
- **AC-4** (EX-4): Given The same, and the pin is 5, when the check runs, then it fails naming format 7, pin 5 and format 6.
- **AC-5** (EX-5): Given No release tag exists, and the change holds rules of format 6, when the check runs, then it passes and prints "no earlier release".
- **AC-6** (EX-6): Given The checks of a commit tag rules as formats 2, 3, 4 and 6, when the highest format of the commit is asked for, then it is 6.
- **AC-7** (EX-7): Given The text of the continuous-integration workflow, when the text test reads it, then it runs the check on every change to the default branch.
- **AC-8** (EX-8): Given A copy of the workflow text with the step taken out, when the text test reads it, then it fails and names the missing step.
