# FRD-17: The checks log how long they take, on this computer only

Status: Draft

## Summary

A project can turn on a local log of how long `drift`, `approve`, `clear` and `spec` take, and `check.ts timings` summarizes it, so the team sees what a parent change costs in time and documents. The log holds no file or project names, sits outside the repository and is never sent anywhere. A failure to write it never changes a check's result.

Last change: 2026-12-20, the project mark and the record of `clear` settled by the owner (D-71)

One feature of the [slice PRD](../PRD.md). Every row has an id; tests, specs and review findings cite the ids.

## Why
[REQ-62](../../requests/REQ-62-local-timing-telemetry.md), accepted with D-69: nothing measures how long a check or a re-approval takes. This first cut serves UC-1 (what a parent change costs until every child is approved again) and UC-2 (which check dominates the wait).

## Requirements covered
R-CHAIN-41.

## Behavior

| ID | Pattern | Requirement |
|---|---|---|
| FR-CHAIN-17-1 | WHERE | WHERE the project configuration turns timings on, each run of `drift`, `approve`, `clear` and `spec` shall add one record to the timings file. |
| FR-CHAIN-17-2 | IF | IF the project configuration does not turn timings on THEN the system shall write no record and create no file. |
| FR-CHAIN-17-3 | always | A record shall hold the date and time, the command, the duration, the number of chain documents, the number of suspect documents and a project mark, a short code derived from the repository that does not spell its name, and nothing else. |
| FR-CHAIN-17-4 | always | The timings file shall be in the user's home folder unless a setting of that computer names another path. |
| FR-CHAIN-17-5 | IF | IF the path of the timings file is inside the repository THEN the system shall write no record and warn that the path must be outside. |
| FR-CHAIN-17-6 | IF | IF a record cannot be written THEN the command shall end with the same result and exit code as without timings, with one warning line. |
| FR-CHAIN-17-7 | WHEN | WHEN the user asks for timings, the system shall list, per command and per chain size (1 to 25, 26 to 100, over 100 documents), the number of runs, the median duration and the longest. |
| FR-CHAIN-17-8 | WHEN | WHEN the user asks for timings, the system shall list each re-approval of a project: from its first record with a suspect document to its next record with none, the time between them and the highest suspect count; one not yet ended is marked open. |
| FR-CHAIN-17-9 | IF | IF a line of the timings file is not a record THEN the system shall skip it and say how many it skipped. |
| FR-CHAIN-17-10 | always | The system shall send no record over a network. |

## Rules and examples

| Rule | Text | Covers |
|---|---|---|
| RULE-1 | Nothing is recorded unless the project asks for it. | FR-CHAIN-17-1, FR-CHAIN-17-2 |
| RULE-2 | The log says how long and how much, never what or where. | FR-CHAIN-17-3, FR-CHAIN-17-10 |
| RULE-3 | The log lives outside the repository and never gets in the way of a check. | FR-CHAIN-17-4, FR-CHAIN-17-5, FR-CHAIN-17-6 |
| RULE-4 | The summary answers what is slow and what a parent change cost. | FR-CHAIN-17-7, FR-CHAIN-17-8, FR-CHAIN-17-9 |

| Example | Rule | Kind | Given | When | Then |
|---|---|---|---|---|---|
| EX-1 | RULE-1 | positive | Timings are on, the chain has 20 documents, 3 of them suspect | `drift` runs | one record is added with command drift, documents 20 and suspect 3, and `drift` still fails for the 3 |
| EX-2 | RULE-1 | negative | The project configuration says nothing about timings | `drift`, `approve`, `clear` and `spec` run | no timings file exists |
| EX-3 | RULE-1 | negative | Timings are on | `status` runs | no record is added |
| EX-4 | RULE-2 | negative | Timings are on, and the project folder is named larder with a document PRD.md | `approve` runs on that document | the record holds the six fields of FR-CHAIN-17-3, and neither "larder" nor "PRD" appears in it, mark included |
| EX-5 | RULE-2 | boundary | Two clones of different projects share one timings file | each runs `drift` | the two records carry different project marks |
| EX-6 | RULE-3 | positive | Timings are on and no setting of the computer names a path | `spec` runs | the record is in the timings file under the user's home folder |
| EX-7 | RULE-3 | negative | A setting names a path inside the repository | `drift` runs | no file is created there and one warning says the path must be outside |
| EX-8 | RULE-3 | boundary | A setting names a path that is a folder, and the chain has no drift | `drift` runs | it passes with exit 0 and one warning line |
| EX-9 | RULE-4 | positive | The file holds 3 drift records of a 20-document chain, lasting 1, 2 and 9 seconds | `check.ts timings` runs | it lists drift, 1 to 25 documents, 3 runs, median 2 s, longest 9 s |
| EX-10 | RULE-4 | boundary | One project's records are suspect 0 at 10:00, 12 at 10:05, 4 at 10:20 and 0 at 10:45, and another project's 0 at 10:10 | `check.ts timings` runs | it lists one re-approval of 40 minutes with 12 suspect documents |
| EX-11 | RULE-4 | boundary | A project's last record has 15 suspect documents | `check.ts timings` runs | that re-approval is marked open, with no duration |
| EX-12 | RULE-4 | negative | The file holds one valid record and the line "abc" | `check.ts timings` runs | it summarizes the record and says 1 line was skipped |
| EX-13 | RULE-4 | boundary | No timings file exists | `check.ts timings` runs | it says there are no records and passes |
| EX-14 | RULE-2 | positive | Timings are on and the chain has 20 documents, none suspect | `approve` runs | the record holds its date and time, approve, its duration, 20, 0 and a project mark |

## Decision table
n/a: each rule is one condition; the examples cover them.

## States
n/a: the log only grows; a re-approval is read from the records, not kept.

## Invariants
n/a: the repository keeps no invariants register yet; EX-4 and EX-8 hold the two that matter.

## Quality criteria

| ID | Characteristic (ISO/IEC 25010) | Criterion |
|---|---|---|
| QC-1 | Functional suitability | All 14 examples pass in the test run: 14 of 14, and the scan reports 0 uncovered examples of this FRD. |
| QC-2 | Performance efficiency | Writing a record adds under 100 ms to a run, measured by the median of 10 runs with timings on and off on a 20-document chain. |
| QC-3 | Compatibility | The examples pass on Linux and Windows in continuous integration. |
| QC-4 | Interaction capability | Each warning names the path and what to do, asserted in EX-7 and EX-8. |
| QC-5 | Reliability | A failed write changes no result or exit code (EX-8). |
| QC-6 | Security | A record holds no file, folder, project or person name (EX-4), and no network call is made. |
| QC-7 | Maintainability | The scan reports 0 dead tags for this FRD at approval. |
| QC-8 | Flexibility | n/a: more commands are a later request (UC-3 to UC-8). |
| QC-9 | Safety | n/a: endangers nobody. |

## Cross-cutting
n/a: the repository keeps no cross-cutting register yet.

## Information
Reads: the project configuration, the chain documents and which are suspect, the timings file. Keeps: the six fields of FR-CHAIN-17-3.

## Open questions
None.

## Acceptance criteria
Generated from the examples, decision table and states; never edited by hand.

- **AC-1** (EX-1): Given Timings are on, the chain has 20 documents, 3 of them suspect, when `drift` runs, then one record is added with command drift, documents 20 and suspect 3, and `drift` still fails for the 3.
- **AC-2** (EX-2): Given The project configuration says nothing about timings, when `drift`, `approve`, `clear` and `spec` run, then no timings file exists.
- **AC-3** (EX-3): Given Timings are on, when `status` runs, then no record is added.
- **AC-4** (EX-4): Given Timings are on, and the project folder is named larder with a document PRD.md, when `approve` runs on that document, then the record holds the six fields of FR-CHAIN-17-3, and neither "larder" nor "PRD" appears in it, mark included.
- **AC-5** (EX-5): Given Two clones of different projects share one timings file, when each runs `drift`, then the two records carry different project marks.
- **AC-6** (EX-6): Given Timings are on and no setting of the computer names a path, when `spec` runs, then the record is in the timings file under the user's home folder.
- **AC-7** (EX-7): Given A setting names a path inside the repository, when `drift` runs, then no file is created there and one warning says the path must be outside.
- **AC-8** (EX-8): Given A setting names a path that is a folder, and the chain has no drift, when `drift` runs, then it passes with exit 0 and one warning line.
- **AC-9** (EX-9): Given The file holds 3 drift records of a 20-document chain, lasting 1, 2 and 9 seconds, when `check.ts timings` runs, then it lists drift, 1 to 25 documents, 3 runs, median 2 s, longest 9 s.
- **AC-10** (EX-10): Given One project's records are suspect 0 at 10:00, 12 at 10:05, 4 at 10:20 and 0 at 10:45, and another project's 0 at 10:10, when `check.ts timings` runs, then it lists one re-approval of 40 minutes with 12 suspect documents.
- **AC-11** (EX-11): Given A project's last record has 15 suspect documents, when `check.ts timings` runs, then that re-approval is marked open, with no duration.
- **AC-12** (EX-12): Given The file holds one valid record and the line "abc", when `check.ts timings` runs, then it summarizes the record and says 1 line was skipped.
- **AC-13** (EX-13): Given No timings file exists, when `check.ts timings` runs, then it says there are no records and passes.
- **AC-14** (EX-14): Given Timings are on and the chain has 20 documents, none suspect, when `approve` runs, then the record holds its date and time, approve, its duration, 20, 0 and a project mark.
