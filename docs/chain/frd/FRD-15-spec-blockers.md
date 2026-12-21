# FRD-15: Every spec says what must be built first

Status: Approved (2026-12-18)
Approval: content p5kRcmzFkF6b; rests on ../PRD.md snoj6U6VBf57

## Summary

Every spec carries a `Blocked by:` line under its header, naming `none` or the specs of its own folder that must be built before it. A name must be a strictly earlier spec, so no cycle can form. The whole check is a format 6 check: below format 6 its failures are warnings. The line is scheduling, not content: it is left out of the fingerprint, so adding it approves nothing again. The graph reads the line as an edge, a query lists the specs that are ready, and one command prints the blockers still open for each spec, ready to copy into the team's task pile. The spec skill and template ask for thin vertical slices and a refactor of its own first.

Last change: 2026-12-18, EX-24: a spec approved before the Blocked by line left the fingerprint still passes (REQ-59, D-67); before that 2026-12-07, a bad name is a format 6 failure too, a warning below it (FR-CHAIN-15-2, EX-9); before that, first draft for the owner, answering REQ-43 (D-44, D-57)

One feature of the [slice PRD](../PRD.md). No technology names. Every row has an id; tests, specs and review findings cite the ids.

## Why
[REQ-43](../../requests/REQ-43-vertical-specs-with-blockers.md), accepted with D-44: a spec should be a thin slice that can be shown on its own, and the order between specs should be written down so a team can take them in parallel without guessing. It builds on the graph of D-52 and sits beside [FRD-13](FRD-13-narrow-reapproval.md) and [FRD-14](FRD-14-where-tests-live.md). A new FRD keeps FRD-01 and FRD-02 approved. The owner's answers of 2026-12-07 are D-57.

## Requirements covered
R-CHAIN-26.

## Behavior

| ID | Pattern | Requirement |
|---|---|---|
| FR-CHAIN-15-1 | always | Every spec shall carry a "Blocked by:" line in its header, directly under its "Fix of:" line when it has one and under its "Rests on:" line otherwise, naming "none" or a comma-separated list of specs. |
| FR-CHAIN-15-2 | IF | IF a name on a "Blocked by:" line is not a spec of the same specs folder, or is not strictly earlier than the spec, by its number NN and then its number k read as numbers, THEN the spec check shall fail it as a format 6 failure and name the spec and the name; below format 6 it shall print the failure as a warning and pass. |
| FR-CHAIN-15-3 | IF | IF a spec has no "Blocked by:" line in its header THEN the spec check shall fail it as a format 6 failure and name the spec; below format 6 it shall print the failure as a warning and pass. |
| FR-CHAIN-15-4 | always | The "Blocked by:" line shall be left out of the fingerprint of a document, as the "Links:" line is, so adding or changing it makes no approved spec fail. |
| FR-CHAIN-15-5 | WHEN | WHEN the graph is built, the system shall add a blocked-by edge from each spec to each spec its "Blocked by:" line names, and none for a name that fails FR-CHAIN-15-2. |
| FR-CHAIN-15-6 | WHEN | WHEN the ready specs are asked for, the system shall list the specs that are not built and whose blockers are all built. |
| FR-CHAIN-15-7 | WHEN | WHEN blockers are asked for a specs folder, the system shall print, for each spec that is not built and has a blocker that is not built, one line "<spec>: <its blockers that are not built>", and nothing for the other specs. |
| FR-CHAIN-15-8 | always | The spec skill and the spec template shall say that a spec is a thin vertical slice that can be shown alone and fits one fresh context, that a refactor which makes the change easy is a spec of its own and comes first, and shall hold the "Blocked by:" line. |

## Rules and examples

| Rule | Text | Covers |
|---|---|---|
| RULE-1 | A spec is blocked only by specs of its own folder that come strictly before it, so the blockers can never form a cycle. | FR-CHAIN-15-1, FR-CHAIN-15-2 |
| RULE-2 | Every spec has the line, the ones written before it included, and the check is a format 6 failure. | FR-CHAIN-15-3 |
| RULE-3 | The line is scheduling, not content: it changes no fingerprint. | FR-CHAIN-15-4 |
| RULE-4 | A spec is ready when it is not built and every spec that blocks it is built. | FR-CHAIN-15-5, FR-CHAIN-15-6, FR-CHAIN-15-7 |
| RULE-5 | The skill and the template carry the shape the line orders: thin, vertical, one context, refactor first. | FR-CHAIN-15-8 |

| Example | Rule | Kind | Given | When | Then |
|---|---|---|---|---|---|
| EX-1 | RULE-1 | positive | SPEC-01-7 has "Blocked by: SPEC-01-4, SPEC-01-6", and both are specs of its folder | the spec check runs | it passes |
| EX-2 | RULE-1 | positive | A spec has "Blocked by: none" | the spec check runs | it passes |
| EX-3 | RULE-1 | negative | SPEC-01-7 has "Blocked by: SPEC-01-9", and the project is pinned to format 6 | the spec check runs | it fails naming SPEC-01-7 and SPEC-01-9 as not earlier |
| EX-4 | RULE-1 | negative | SPEC-01-7 has "Blocked by: SPEC-01-7", and the project is pinned to format 6 | the spec check runs | it fails naming SPEC-01-7 as not earlier |
| EX-5 | RULE-1 | negative | SPEC-01-7 has "Blocked by: SPEC-01-3", the folder has no SPEC-01-3, and the project is pinned to format 6 | the spec check runs | it fails naming SPEC-01-3 as not a spec of this folder |
| EX-6 | RULE-1 | boundary | SPEC-01-10 has "Blocked by: SPEC-01-9" | the spec check runs | it passes, because 9 is read as a number before 10 |
| EX-7 | RULE-1 | boundary | SPEC-02-1 has "Blocked by: SPEC-01-4", and both are in the same folder | the spec check runs | it passes, because 01 comes before 02 |
| EX-8 | RULE-1 | boundary | A spec holds the line "Blocked by: none" below its first heading and none in its header, and the project is pinned to format 6 | the spec check runs | it fails as a spec with no "Blocked by:" line in its header |
| EX-9 | RULE-1 | boundary | The project is pinned to format 5, and SPEC-01-7 has "Blocked by: SPEC-01-9" | the spec check runs | it passes and prints the failure as a warning |
| EX-10 | RULE-2 | negative | The project is pinned to format 6 and a spec has no "Blocked by:" line | the spec check runs | it fails naming the spec |
| EX-11 | RULE-2 | boundary | The same, and the project is pinned to format 5 | the spec check runs | it passes and prints the failure as a warning |
| EX-12 | RULE-2 | positive | The project is pinned to format 6 and a spec has "Blocked by: none" in its header | the spec check runs | it passes with no warning |
| EX-13 | RULE-3 | positive | An approved spec, and a "Blocked by: none" line is added under its header | status runs | the spec still passes and nothing is suspect |
| EX-14 | RULE-3 | negative | The same, and a word of its Build section also changes | status runs | it fails: body changed since approval |
| EX-15 | RULE-4 | positive | SPEC-01-7 has "Blocked by: SPEC-01-4" | the graph is built | it holds a blocked-by edge from SPEC-01-7 to SPEC-01-4 |
| EX-16 | RULE-4 | positive | SPEC-01-4 is built, and SPEC-01-7, which is blocked by it, is not | the ready specs are asked for | it lists SPEC-01-7 |
| EX-17 | RULE-4 | negative | SPEC-01-4 is not built, and SPEC-01-7 is blocked by it | the ready specs are asked for | it lists SPEC-01-4 and not SPEC-01-7 |
| EX-18 | RULE-4 | boundary | A built spec | the ready specs are asked for | it does not list the built spec |
| EX-19 | RULE-4 | positive | SPEC-01-7 is blocked by SPEC-01-4, which is not built, and by SPEC-01-5, which is built | blockers are asked for its folder | it prints "SPEC-01-7: SPEC-01-4" |
| EX-20 | RULE-4 | boundary | Every blocker of SPEC-01-7 is built | blockers are asked for its folder | it prints nothing for SPEC-01-7 and exits 0 |
| EX-21 | RULE-5 | positive | The text of the spec skill | the text test reads it | it says a spec is a thin vertical slice, shown alone, fitting one fresh context, and that a refactor comes first as a spec of its own |
| EX-22 | RULE-5 | positive | The text of the spec template | the text test reads it | it holds the "Blocked by:" line |
| EX-23 | RULE-5 | negative | A copy of the spec skill text with the refactor-first sentence taken out | the text test reads it | it fails and names the missing sentence |
| EX-24 | RULE-3 | boundary | An approved spec whose stored fingerprint was taken before FR-CHAIN-15-4, with its "Blocked by:" line inside, and the file is unchanged | status runs | the spec still passes and nothing is suspect |

## Decision table
n/a: each rule is one condition; the examples cover them.

## States
n/a: nothing here keeps state; built is computed from the tests (D-41) and read on each run.

## Invariants
n/a: the repository keeps no invariants register yet; RULE-1 to RULE-5 are covered by the examples.

## Quality criteria

| ID | Characteristic (ISO/IEC 25010) | Criterion |
|---|---|---|
| QC-1 | Functional suitability | All 23 examples pass in the test run: 23 of 23, and the scan reports 0 uncovered examples of this FRD. |
| QC-2 | Performance efficiency | n/a: the line is read with the spec already read once per run; FRD-01 QC-2 bounds the full run. |
| QC-3 | Compatibility | n/a: names are spec ids, with no path. |
| QC-4 | Interaction capability | Every failure names the spec, the name on its line and why it fails, asserted in EX-3, EX-4 and EX-5. |
| QC-5 | Reliability | n/a: a wrong result only fails a check or a report. |
| QC-6 | Security | n/a: it reads files inside the project only. |
| QC-7 | Maintainability | The scan reports 0 dead tags and 0 uncovered examples for this FRD at approval. |
| QC-8 | Flexibility | n/a: nothing here is configured. |
| QC-9 | Safety | n/a: endangers nobody. |

## Cross-cutting
n/a: the repository keeps no cross-cutting register yet.

## Information
Reads: the header of each spec of a folder, the covers tags of the tests (for built), the format pin.

## Open questions
None.

## Acceptance criteria
Generated from the examples, decision table and states; never edited by hand.

- **AC-1** (EX-1): Given SPEC-01-7 has "Blocked by: SPEC-01-4, SPEC-01-6", and both are specs of its folder, when the spec check runs, then it passes.
- **AC-2** (EX-2): Given A spec has "Blocked by: none", when the spec check runs, then it passes.
- **AC-3** (EX-3): Given SPEC-01-7 has "Blocked by: SPEC-01-9", and the project is pinned to format 6, when the spec check runs, then it fails naming SPEC-01-7 and SPEC-01-9 as not earlier.
- **AC-4** (EX-4): Given SPEC-01-7 has "Blocked by: SPEC-01-7", and the project is pinned to format 6, when the spec check runs, then it fails naming SPEC-01-7 as not earlier.
- **AC-5** (EX-5): Given SPEC-01-7 has "Blocked by: SPEC-01-3", the folder has no SPEC-01-3, and the project is pinned to format 6, when the spec check runs, then it fails naming SPEC-01-3 as not a spec of this folder.
- **AC-6** (EX-6): Given SPEC-01-10 has "Blocked by: SPEC-01-9", when the spec check runs, then it passes, because 9 is read as a number before 10.
- **AC-7** (EX-7): Given SPEC-02-1 has "Blocked by: SPEC-01-4", and both are in the same folder, when the spec check runs, then it passes, because 01 comes before 02.
- **AC-8** (EX-8): Given A spec holds the line "Blocked by: none" below its first heading and none in its header, and the project is pinned to format 6, when the spec check runs, then it fails as a spec with no "Blocked by:" line in its header.
- **AC-9** (EX-9): Given The project is pinned to format 5, and SPEC-01-7 has "Blocked by: SPEC-01-9", when the spec check runs, then it passes and prints the failure as a warning.
- **AC-10** (EX-10): Given The project is pinned to format 6 and a spec has no "Blocked by:" line, when the spec check runs, then it fails naming the spec.
- **AC-11** (EX-11): Given The same, and the project is pinned to format 5, when the spec check runs, then it passes and prints the failure as a warning.
- **AC-12** (EX-12): Given The project is pinned to format 6 and a spec has "Blocked by: none" in its header, when the spec check runs, then it passes with no warning.
- **AC-13** (EX-13): Given An approved spec, and a "Blocked by: none" line is added under its header, when status runs, then the spec still passes and nothing is suspect.
- **AC-14** (EX-14): Given The same, and a word of its Build section also changes, when status runs, then it fails: body changed since approval.
- **AC-15** (EX-15): Given SPEC-01-7 has "Blocked by: SPEC-01-4", when the graph is built, then it holds a blocked-by edge from SPEC-01-7 to SPEC-01-4.
- **AC-16** (EX-16): Given SPEC-01-4 is built, and SPEC-01-7, which is blocked by it, is not, when the ready specs are asked for, then it lists SPEC-01-7.
- **AC-17** (EX-17): Given SPEC-01-4 is not built, and SPEC-01-7 is blocked by it, when the ready specs are asked for, then it lists SPEC-01-4 and not SPEC-01-7.
- **AC-18** (EX-18): Given A built spec, when the ready specs are asked for, then it does not list the built spec.
- **AC-19** (EX-19): Given SPEC-01-7 is blocked by SPEC-01-4, which is not built, and by SPEC-01-5, which is built, when blockers are asked for its folder, then it prints "SPEC-01-7: SPEC-01-4".
- **AC-20** (EX-20): Given Every blocker of SPEC-01-7 is built, when blockers are asked for its folder, then it prints nothing for SPEC-01-7 and exits 0.
- **AC-21** (EX-21): Given The text of the spec skill, when the text test reads it, then it says a spec is a thin vertical slice, shown alone, fitting one fresh context, and that a refactor comes first as a spec of its own.
- **AC-22** (EX-22): Given The text of the spec template, when the text test reads it, then it holds the "Blocked by:" line.
- **AC-23** (EX-23): Given A copy of the spec skill text with the refactor-first sentence taken out, when the text test reads it, then it fails and names the missing sentence.
