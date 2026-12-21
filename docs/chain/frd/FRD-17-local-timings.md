# FRD-17: The checks log how long they take, on this computer only

Status: Draft

## Summary

A project can turn on a local log of how long `drift`, `approve`, `clear` and `spec` take, and `check.ts timings` summarizes it, so the team sees what a parent change costs in time and documents. A record holds six fields and no file or project names, goes to a file outside the repository and never leaves the computer. A failure to write it never changes a check's result.

Last change: 2026-12-20, gaps from the independent review closed: when a record is written and counted, the project mark, the size boundaries, exact texts and more examples (D-71)

One feature of the [slice PRD](../PRD.md). Every row has an id; tests, specs and review findings cite the ids.

## Why
[REQ-62](../../requests/REQ-62-local-timing-telemetry.md), accepted with D-69, and D-71 for the project mark and the record of `clear`: nothing measures how long a check or a re-approval takes. This first cut serves UC-1 (what a parent change costs until every child is approved again) and UC-2 (which check dominates the wait).

## Requirements covered
R-CHAIN-41.

## Behavior

| ID | Pattern | Requirement |
|---|---|---|
| FR-CHAIN-17-1 | WHERE | WHERE the project configuration key `timings` is true, each run of `drift`, `approve`, `clear` and `spec` shall add one record to the timings file when it ends, whatever its result. |
| FR-CHAIN-17-2 | IF | IF the key `timings` is absent or is anything but true THEN the system shall write no record and create no file. |
| FR-CHAIN-17-3 | always | A record shall hold the date and time the run ended, the command, the duration in whole milliseconds, the number of chain documents, the number of suspect documents counted when the run ended, and the project mark, and nothing else. |
| FR-CHAIN-17-4 | always | The project mark shall be the first 8 characters of a hash of the repository's first commit id, so every clone of one project has the same mark and the mark does not spell the project's name. |
| FR-CHAIN-17-5 | IF | IF the repository has no commit THEN the system shall write no record. |
| FR-CHAIN-17-6 | always | The timings file shall be in the user's home folder unless the setting SCRIPTORIUM_TIMINGS_FILE of that computer names another path. |
| FR-CHAIN-17-7 | IF | IF the path of the timings file is inside the repository THEN the system shall write no record and print "timings: <path> is inside the repository; set a path outside it". |
| FR-CHAIN-17-8 | IF | IF a record cannot be written THEN the command shall end with the same result and exit code as without timings, and print "timings: could not write <path>". |
| FR-CHAIN-17-9 | WHEN | WHEN the user runs `check.ts timings`, the system shall list, per command and per chain size (0 to 25, 26 to 100, over 100 documents), the number of runs, the median duration (for an even number of runs, the mean of the two middle ones) and the longest, in whole milliseconds. |
| FR-CHAIN-17-10 | WHEN | WHEN the user runs `check.ts timings`, the system shall list each re-approval of a project mark: it starts at a record with suspect documents and ends at the next record with none, taken in date-and-time order with equal times in file order; the list shows the minutes between them and the highest suspect count, and a re-approval with no ending is marked open. |
| FR-CHAIN-17-11 | IF | IF a line of the timings file is not a record, meaning it lacks any of the six fields or one is not valid, THEN the system shall skip it and print "timings: skipped <n> lines"; a blank line is skipped without being counted. |
| FR-CHAIN-17-12 | always | The system shall send no record over a network. |
| FR-CHAIN-17-13 | always | `check.ts timings` and every command other than the four of FR-CHAIN-17-1 shall write no record. |

## Rules and examples

| Rule | Text | Covers |
|---|---|---|
| RULE-1 | Nothing is recorded unless the project asks for it, and only the four commands write. | FR-CHAIN-17-1, FR-CHAIN-17-2, FR-CHAIN-17-13 |
| RULE-2 | The log says how long and how much, never what or where; one project keeps one mark. | FR-CHAIN-17-3, FR-CHAIN-17-4, FR-CHAIN-17-5 |
| RULE-3 | The log lives outside the repository and never gets in the way of a check. | FR-CHAIN-17-6, FR-CHAIN-17-7, FR-CHAIN-17-8 |
| RULE-4 | The summary answers what is slow and what a parent change cost. | FR-CHAIN-17-9, FR-CHAIN-17-10, FR-CHAIN-17-11 |
| RULE-5 | A record never leaves the computer. | FR-CHAIN-17-12 |

| Example | Rule | Kind | Given | When | Then |
|---|---|---|---|---|---|
| EX-1 | RULE-1 | positive | `timings` is true, the chain has 20 documents, 3 of them suspect | `drift` runs | one record is added with command drift, documents 20 and suspect 3, and `drift` still fails for the 3 |
| EX-2 | RULE-1 | negative | The project configuration has no key `timings` | `drift`, `approve`, `clear` and `spec` run | no timings file exists |
| EX-3 | RULE-1 | negative | The key `timings` is "yes" | `drift` runs | no timings file exists |
| EX-4 | RULE-1 | negative | `timings` is true | `status` runs, then `check.ts timings` runs | no record is added by either |
| EX-5 | RULE-1 | positive | `timings` is true, the chain has 16 documents, 4 of them suspect | `clear` runs on one of them | one record is added with command clear, documents 16 and suspect 3 |
| EX-6 | RULE-1 | boundary | `timings` is true and the parent of the document is not approved | `approve` runs and is refused | one record is added with command approve, and the refusal and its exit code are unchanged |
| EX-7 | RULE-2 | negative | `timings` is true, the project folder is named larder with a document PRD.md | `approve` runs on that document | neither "larder" nor "PRD" appears anywhere in the record |
| EX-8 | RULE-2 | positive | `timings` is true and the chain has 20 documents, none suspect | `approve` runs | the record holds the end date and time, approve, its duration in milliseconds, 20, 0 and an 8-character mark |
| EX-9 | RULE-2 | boundary | Two repositories with different first commits share one timings file | each runs `drift` | the two records carry different marks |
| EX-10 | RULE-2 | boundary | Two clones of one repository | each runs `drift` | the two records carry the same mark |
| EX-11 | RULE-2 | negative | `timings` is true and the repository has no commit | `drift` runs | no record is added |
| EX-12 | RULE-3 | positive | `timings` is true and the setting SCRIPTORIUM_TIMINGS_FILE is not set | `spec` runs | the record is in a file under the user's home folder |
| EX-13 | RULE-3 | positive | The setting names C:/logs/t.log, outside the repository | `spec` runs | the record is in C:/logs/t.log |
| EX-14 | RULE-3 | negative | The repository is at /work/app and the setting names /work/app/logs/t.log | `drift` runs | no file is created there and it prints "timings: /work/app/logs/t.log is inside the repository; set a path outside it" |
| EX-15 | RULE-3 | boundary | The repository is at /work/app and the setting names /work/app-logs/t.log | `drift` runs | the record is written there: it is a sibling folder, not inside |
| EX-16 | RULE-3 | boundary | The setting names a folder, and the chain has no drift | `drift` runs | it exits 0 with the same result as without timings and prints "timings: could not write" followed by that path |
| EX-17 | RULE-3 | boundary | The timings file is read-only and `approve` of a valid document would pass | `approve` runs | it approves, exits 0 and prints "timings: could not write" followed by that path |
| EX-18 | RULE-4 | positive | The file holds 3 drift records of a 20-document chain lasting 1000, 2000 and 9000 ms | `check.ts timings` runs | it prints "drift, 0-25 documents, 3 runs, median 2000 ms, longest 9000 ms" |
| EX-19 | RULE-4 | boundary | Drift records exist for chains of 0, 25, 26, 100 and 101 documents | `check.ts timings` runs | it prints three lines: 0-25 with 2 runs, 26-100 with 2 runs and over 100 with 1 run |
| EX-20 | RULE-4 | boundary | Two drift records of 1000 and 2000 ms for a 20-document chain | `check.ts timings` runs | the median is 1500 ms |
| EX-21 | RULE-4 | positive | One mark has records suspect 0 at 10:00, 12 at 10:05, 4 at 10:20 and 0 at 10:45, and another mark 0 at 10:10 | `check.ts timings` runs | it prints one re-approval of that mark: 40 minutes, highest suspect 12 |
| EX-22 | RULE-4 | boundary | One mark has records suspect 12 then suspect 0 with the same date and time, in that file order | `check.ts timings` runs | it prints one re-approval of 0 minutes with highest suspect 12 |
| EX-23 | RULE-4 | boundary | A mark's last record has 15 suspect documents | `check.ts timings` runs | it prints "open" and 15 suspect for that re-approval, with no minutes |
| EX-24 | RULE-4 | negative | The file holds one valid record, the line "abc", a record without its mark and a blank line | `check.ts timings` runs | it summarizes the one record and prints "timings: skipped 2 lines" |
| EX-25 | RULE-4 | boundary | No timings file exists | `check.ts timings` runs | it prints "timings: no records" and exits 0 |
| EX-26 | RULE-5 | positive | `timings` is true and every network connection is refused | `drift` runs | it ends with the same result and the record is written |
| EX-27 | RULE-5 | negative | `timings` is true and the run is watched for network use | `drift`, `approve`, `clear`, `spec` and `check.ts timings` run | none of them opens a connection |

## Decision table
n/a: each rule is one condition; the examples cover them.

## States
n/a: the log only grows; a re-approval is read from the records, not kept.

## Invariants
n/a: the repository keeps no invariants register yet; EX-7 and EX-16 hold the two that matter.

## Quality criteria

| ID | Characteristic (ISO/IEC 25010) | Criterion |
|---|---|---|
| QC-1 | Functional suitability | All 27 examples pass in the test run: 27 of 27, and the scan reports 0 uncovered examples of this FRD. |
| QC-2 | Performance efficiency | Writing a record adds under 100 ms to a run, measured by the median of 10 runs with timings on and off on a 20-document chain. |
| QC-3 | Compatibility | The examples pass on Linux and Windows in continuous integration. |
| QC-4 | Interaction capability | Each warning names the path and what to do, asserted in EX-14, EX-16 and EX-17. |
| QC-5 | Reliability | A failed write changes no result or exit code (EX-16, EX-17). |
| QC-6 | Security | A record holds no file, folder, project or person name (EX-7), and a refused network changes nothing (EX-26). |
| QC-7 | Maintainability | The scan reports 0 dead tags for this FRD at approval. |
| QC-8 | Flexibility | n/a: more commands are a later request (UC-3 to UC-8). |
| QC-9 | Safety | n/a: endangers nobody. |

## Cross-cutting
n/a: the repository keeps no cross-cutting register yet.

## Information
Reads: the project configuration, the chain documents and which are suspect, the repository's first commit, the timings file. Keeps: the six fields of FR-CHAIN-17-3.

## Open questions
None.

## Acceptance criteria
Generated from the examples, decision table and states; never edited by hand.

- **AC-1** (EX-1): Given `timings` is true, the chain has 20 documents, 3 of them suspect, when `drift` runs, then one record is added with command drift, documents 20 and suspect 3, and `drift` still fails for the 3.
- **AC-2** (EX-2): Given The project configuration has no key `timings`, when `drift`, `approve`, `clear` and `spec` run, then no timings file exists.
- **AC-3** (EX-3): Given The key `timings` is "yes", when `drift` runs, then no timings file exists.
- **AC-4** (EX-4): Given `timings` is true, when `status` runs, then `check.ts timings` runs, then no record is added by either.
- **AC-5** (EX-5): Given `timings` is true, the chain has 16 documents, 4 of them suspect, when `clear` runs on one of them, then one record is added with command clear, documents 16 and suspect 3.
- **AC-6** (EX-6): Given `timings` is true and the parent of the document is not approved, when `approve` runs and is refused, then one record is added with command approve, and the refusal and its exit code are unchanged.
- **AC-7** (EX-7): Given `timings` is true, the project folder is named larder with a document PRD.md, when `approve` runs on that document, then neither "larder" nor "PRD" appears anywhere in the record.
- **AC-8** (EX-8): Given `timings` is true and the chain has 20 documents, none suspect, when `approve` runs, then the record holds the end date and time, approve, its duration in milliseconds, 20, 0 and an 8-character mark.
- **AC-9** (EX-9): Given Two repositories with different first commits share one timings file, when each runs `drift`, then the two records carry different marks.
- **AC-10** (EX-10): Given Two clones of one repository, when each runs `drift`, then the two records carry the same mark.
- **AC-11** (EX-11): Given `timings` is true and the repository has no commit, when `drift` runs, then no record is added.
- **AC-12** (EX-12): Given `timings` is true and the setting SCRIPTORIUM_TIMINGS_FILE is not set, when `spec` runs, then the record is in a file under the user's home folder.
- **AC-13** (EX-13): Given The setting names C:/logs/t.log, outside the repository, when `spec` runs, then the record is in C:/logs/t.log.
- **AC-14** (EX-14): Given The repository is at /work/app and the setting names /work/app/logs/t.log, when `drift` runs, then no file is created there and it prints "timings: /work/app/logs/t.log is inside the repository; set a path outside it".
- **AC-15** (EX-15): Given The repository is at /work/app and the setting names /work/app-logs/t.log, when `drift` runs, then the record is written there: it is a sibling folder, not inside.
- **AC-16** (EX-16): Given The setting names a folder, and the chain has no drift, when `drift` runs, then it exits 0 with the same result as without timings and prints "timings: could not write" followed by that path.
- **AC-17** (EX-17): Given The timings file is read-only and `approve` of a valid document would pass, when `approve` runs, then it approves, exits 0 and prints "timings: could not write" followed by that path.
- **AC-18** (EX-18): Given The file holds 3 drift records of a 20-document chain lasting 1000, 2000 and 9000 ms, when `check.ts timings` runs, then it prints "drift, 0-25 documents, 3 runs, median 2000 ms, longest 9000 ms".
- **AC-19** (EX-19): Given Drift records exist for chains of 0, 25, 26, 100 and 101 documents, when `check.ts timings` runs, then it prints three lines: 0-25 with 2 runs, 26-100 with 2 runs and over 100 with 1 run.
- **AC-20** (EX-20): Given Two drift records of 1000 and 2000 ms for a 20-document chain, when `check.ts timings` runs, then the median is 1500 ms.
- **AC-21** (EX-21): Given One mark has records suspect 0 at 10:00, 12 at 10:05, 4 at 10:20 and 0 at 10:45, and another mark 0 at 10:10, when `check.ts timings` runs, then it prints one re-approval of that mark: 40 minutes, highest suspect 12.
- **AC-22** (EX-22): Given One mark has records suspect 12 then suspect 0 with the same date and time, in that file order, when `check.ts timings` runs, then it prints one re-approval of 0 minutes with highest suspect 12.
- **AC-23** (EX-23): Given A mark's last record has 15 suspect documents, when `check.ts timings` runs, then it prints "open" and 15 suspect for that re-approval, with no minutes.
- **AC-24** (EX-24): Given The file holds one valid record, the line "abc", a record without its mark and a blank line, when `check.ts timings` runs, then it summarizes the one record and prints "timings: skipped 2 lines".
- **AC-25** (EX-25): Given No timings file exists, when `check.ts timings` runs, then it prints "timings: no records" and exits 0.
- **AC-26** (EX-26): Given `timings` is true and every network connection is refused, when `drift` runs, then it ends with the same result and the record is written.
- **AC-27** (EX-27): Given `timings` is true and the run is watched for network use, when `drift`, `approve`, `clear`, `spec` and `check.ts timings` run, then none of them opens a connection.
