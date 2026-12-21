# FRD-17: The checks log how long they take, on this computer only

Status: Draft

## Summary

A project can turn on a local log of how long `drift`, `approve`, `clear` and `spec` take, and `check.ts timings` summarizes it, so the team sees what a parent change costs in time and documents. A record holds six fields and no file or project names, goes to a file outside the repository and never leaves the computer. A failure to write it never changes a check's result.

Last change: 2026-12-20, second independent review closed: exact record values, the mark of a shallow clone, paths that resolve, output lines, consecutive re-approvals and examples that build the same on every system (D-71)

One feature of the [slice PRD](../PRD.md). Every row has an id; tests, specs and review findings cite the ids.

## Why
[REQ-62](../../requests/REQ-62-local-timing-telemetry.md), accepted with D-69, and D-71 for the project mark and the record of `clear`: nothing measures how long a check or a re-approval takes. This first cut serves UC-1 and UC-2. A re-approval is measured from the first record that shows suspect documents, not from the edit of the parent, so it understates the wait by the time before the next run of a command.

## Requirements covered
R-CHAIN-41.

## Behavior

| ID | Pattern | Requirement |
|---|---|---|
| FR-CHAIN-17-1 | WHERE | WHERE the project configuration key `timings` is the value true, each run of `drift`, `approve`, `clear` and `spec` shall add one record to the timings file when it ends, whatever its result, except where FR-CHAIN-17-5 or FR-CHAIN-17-7 says no record. |
| FR-CHAIN-17-2 | IF | IF the key `timings` is absent or is any value but true THEN the system shall write no record and create no file. |
| FR-CHAIN-17-3 | always | A record shall hold the date and time the run ended in UTC to the second, the command, the duration in whole milliseconds, the number of documents that status lists, the number of those that are suspect when the run ends, and the project mark, and nothing else. |
| FR-CHAIN-17-4 | always | The project mark shall be the first 8 characters of the id of the oldest root commit of the repository, the one with the smallest id when there are several, so every clone of one project has the same mark and the mark does not spell the project's name. |
| FR-CHAIN-17-5 | IF | IF the repository has no commit, or is a shallow clone, THEN the system shall write no record. |
| FR-CHAIN-17-6 | always | The timings file shall be the file timings.log in the folder .scriptorium of the user's home folder, unless the setting SCRIPTORIUM_TIMINGS_FILE of that computer names another path. |
| FR-CHAIN-17-7 | IF | IF the path of the timings file, once `..` and links are resolved and a relative path is read from the repository root, is inside the repository THEN the system shall write no record, end with the result and exit code it has without timings, and print "timings: <path> is inside the repository; set a path outside it". |
| FR-CHAIN-17-8 | IF | IF a record cannot be written THEN the command shall end with the same result and exit code as without timings, and print "timings: could not write <path>; check that it is a writable file". |
| FR-CHAIN-17-9 | WHEN | WHEN the user runs `check.ts timings`, the system shall print to standard output, for each command in the order drift, approve, clear, spec and each chain size in ascending order (0-25, 26-100, over 100 documents), the line "<command>, <size> documents, runs <n>, median <m> ms, longest <l> ms", the median being the middle duration, or for an even number of runs the mean of the two middle ones rounded down. |
| FR-CHAIN-17-10 | WHEN | WHEN the user runs `check.ts timings`, the system shall print for each project mark, taking its records in date-and-time order with equal times in file order, one line "re-approval <mark>, <minutes> min, highest suspect <k>" for each run of records that starts at a record with suspect documents that follows a record with none or follows nothing, and ends at the next record with none, the minutes being whole and rounded down and k the highest suspect count in the run; a run with no ending shall print "re-approval <mark>, open, highest suspect <k>". |
| FR-CHAIN-17-11 | IF | IF an entry of the timings file is not a record THEN the system shall skip it and print "timings: skipped <n> entries"; a record is valid when it has all six fields, the command is one of the four, the numbers are whole and not negative, the suspect count is not above the document count and the mark is 8 characters; a blank line is ignored and not counted. |
| FR-CHAIN-17-12 | always | The system shall open no network connection for a record. |
| FR-CHAIN-17-13 | always | `check.ts timings` and every command other than the four of FR-CHAIN-17-1 shall write no record. |
| FR-CHAIN-17-14 | IF | IF `check.ts timings` finds no valid record THEN the system shall print "timings: no records" and exit 0. |

## Rules and examples

| Rule | Text | Covers |
|---|---|---|
| RULE-1 | Nothing is recorded unless the project asks for it, and only the four commands write. | FR-CHAIN-17-1, FR-CHAIN-17-2, FR-CHAIN-17-13 |
| RULE-2 | The log says how long and how much, never what or where; one project keeps one mark. | FR-CHAIN-17-3, FR-CHAIN-17-4, FR-CHAIN-17-5 |
| RULE-3 | The log lives outside the repository and never gets in the way of a check. | FR-CHAIN-17-6, FR-CHAIN-17-7, FR-CHAIN-17-8 |
| RULE-4 | The summary answers what is slow and what a parent change cost. | FR-CHAIN-17-9, FR-CHAIN-17-10, FR-CHAIN-17-11, FR-CHAIN-17-14 |
| RULE-5 | A record never leaves the computer. | FR-CHAIN-17-12 |

In the examples, `<tmp>` is a fresh empty folder the test makes, and the repository is `<tmp>/repo`.

| Example | Rule | Kind | Given | When | Then |
|---|---|---|---|---|---|
| EX-1 | RULE-1 | positive | `timings` is true, the chain has 20 documents, 3 of them suspect | `drift` runs | one record is added with command drift, documents 20 and suspect 3, and `drift` still fails for the 3 |
| EX-2 | RULE-1 | negative | The project configuration has no key `timings` | `drift`, `approve`, `clear` and `spec` run | no timings file exists |
| EX-3 | RULE-1 | negative | The key `timings` is the text "yes", then the number 1, then the text "true" | `drift` runs each time | no timings file exists |
| EX-4 | RULE-1 | negative | `timings` is true | `status` runs, then `check.ts timings` runs | no record is added by either |
| EX-5 | RULE-1 | positive | `timings` is true, the chain has 16 documents, 4 of them suspect | `clear` runs on one of them | one record is added with command clear, documents 16 and suspect 3 |
| EX-6 | RULE-1 | boundary | `timings` is true, the chain has 16 documents, 2 suspect, and the parent of the document is not approved | `approve` runs on it and is refused | one record is added with command approve, documents 16 and suspect 2, and the refusal and its exit code are unchanged |
| EX-7 | RULE-1 | boundary | `timings` is true and the spec has a failing check | `spec` runs and fails | one record is added with command spec, and the failure and its exit code are unchanged |
| EX-8 | RULE-2 | negative | `timings` is true, the project folder is named larder with a document PRD.md | `approve` runs on that document | neither "larder" nor "PRD" appears anywhere in the record |
| EX-9 | RULE-2 | positive | `timings` is true and the chain has 20 documents, none suspect | `approve` runs | the record holds the end time in UTC to the second, approve, its duration in milliseconds, 20, 0 and an 8-character mark |
| EX-10 | RULE-2 | boundary | Two repositories with different first commits share one timings file | each runs `drift` | the two records carry different marks |
| EX-11 | RULE-2 | boundary | Two clones of one repository, and one clone has one more commit | each runs `drift` | the two records carry the same mark, the first 8 characters of the oldest root commit id |
| EX-12 | RULE-2 | negative | `timings` is true and the repository has no commit | `drift` runs | no record is added |
| EX-13 | RULE-2 | negative | `timings` is true and the repository is a shallow clone | `drift` runs | no record is added |
| EX-14 | RULE-3 | positive | `timings` is true, the home folder is `<tmp>/home` and SCRIPTORIUM_TIMINGS_FILE is not set | `spec` runs on a spec of a chain of 20 documents, none suspect | `<tmp>/home/.scriptorium/timings.log` holds one record with command spec, documents 20 and suspect 0 |
| EX-15 | RULE-3 | positive | The setting names `<tmp>/logs/t.log`, outside the repository | `spec` runs | the record is in `<tmp>/logs/t.log` |
| EX-16 | RULE-3 | negative | The setting names `<tmp>/repo/logs/t.log` and the chain has no drift | `drift` runs | no file is created there, it exits 0 and prints "timings: <tmp>/repo/logs/t.log is inside the repository; set a path outside it" |
| EX-17 | RULE-3 | boundary | The setting names `<tmp>/repo-logs/t.log`, a sibling folder | `drift` runs | the record is written there |
| EX-18 | RULE-3 | negative | The setting names `<tmp>/repo-logs/../repo/t.log` | `drift` runs | no file is created and it prints the "inside the repository" line with that path |
| EX-19 | RULE-3 | boundary | The setting names a folder that exists, and the chain has no drift | `drift` runs | it exits 0 and prints "timings: could not write <that path>; check that it is a writable file" |
| EX-20 | RULE-3 | boundary | The setting names `<tmp>/f.txt/t.log` where f.txt is a regular file, and `approve` of a valid document would pass | `approve` runs | it approves, exits 0 and prints the "could not write" line with that path |
| EX-21 | RULE-4 | positive | The file holds 3 drift records of a 20-document chain lasting 1000, 2000 and 9000 ms | `check.ts timings` runs | it prints "drift, 0-25 documents, runs 3, median 2000 ms, longest 9000 ms" |
| EX-22 | RULE-4 | boundary | Drift records of 1000 ms exist for chains of 0, 25, 26, 100 and 101 documents | `check.ts timings` runs | it prints "drift, 0-25 documents, runs 2, median 1000 ms, longest 1000 ms", then "drift, 26-100 documents, runs 2, median 1000 ms, longest 1000 ms", then "drift, over 100 documents, runs 1, median 1000 ms, longest 1000 ms" |
| EX-23 | RULE-4 | boundary | Two drift records of 1000 and 2001 ms for a 20-document chain | `check.ts timings` runs | it prints a median of 1500 ms |
| EX-24 | RULE-4 | positive | Mark aaaaaaaa has records with suspect 0 at 2026-12-20T10:00:00Z, 12 at 10:05:00Z, 4 at 10:20:00Z and 0 at 10:45:00Z, and mark bbbbbbbb has suspect 0 at 10:10:00Z | `check.ts timings` runs | it prints "re-approval aaaaaaaa, 40 min, highest suspect 12" and no re-approval line for bbbbbbbb |
| EX-25 | RULE-4 | boundary | Mark aaaaaaaa has suspect 12 at 10:00:00Z, 0 at 10:30:00Z, 5 at 11:00:00Z and 0 at 11:20:00Z | `check.ts timings` runs | it prints "re-approval aaaaaaaa, 30 min, highest suspect 12" then "re-approval aaaaaaaa, 20 min, highest suspect 5" |
| EX-26 | RULE-4 | boundary | Mark aaaaaaaa has a record with suspect 12 and then one with suspect 0, both at 10:00:00Z, in that file order | `check.ts timings` runs | it prints "re-approval aaaaaaaa, 0 min, highest suspect 12" |
| EX-27 | RULE-4 | boundary | Mark aaaaaaaa has suspect 0 at 10:00:00Z, 9 at 10:05:00Z and 15 at 10:20:00Z | `check.ts timings` runs | it prints "re-approval aaaaaaaa, open, highest suspect 15" |
| EX-28 | RULE-4 | negative | The file holds one valid record, the entry "abc", a record with no mark, a record with documents 20 and suspect 21, and a blank line | `check.ts timings` runs | it summarizes the one valid record and prints "timings: skipped 3 entries" |
| EX-29 | RULE-4 | boundary | No timings file exists, then a file that holds only the entry "abc" | `check.ts timings` runs each time | each time it prints "timings: no records" and exits 0, and the second time it also prints "timings: skipped 1 entries" |
| EX-30 | RULE-5 | positive | `timings` is true and every network call is made to throw and is counted | `drift`, `approve`, `clear` and `spec` run | each ends with the result it has without timings and writes its record |
| EX-31 | RULE-5 | negative | The same calls are counted | the same four commands and `check.ts timings` run | the count of network calls is 0 |

## Decision table
n/a: each rule is one condition; the examples cover them.

## States
n/a: the log only grows; a re-approval is read from the records, not kept.

## Invariants
n/a: the repository keeps no invariants register yet; EX-8 and EX-19 hold the two that matter.

## Quality criteria

| ID | Characteristic (ISO/IEC 25010) | Criterion |
|---|---|---|
| QC-1 | Functional suitability | All 31 examples pass in the test run: 31 of 31, and the scan reports 0 uncovered examples of this FRD. |
| QC-2 | Performance efficiency | Writing a record adds under 100 ms to a run, measured once at approval as the median of 10 runs with timings on and off on a 20-document chain; it is not asserted in continuous integration. |
| QC-3 | Compatibility | The examples pass on Linux and Windows in continuous integration, with `<tmp>` paths. |
| QC-4 | Interaction capability | Each warning names the path and what to do, asserted in EX-16, EX-19 and EX-20. |
| QC-5 | Reliability | A failed write changes no result or exit code (EX-19, EX-20). |
| QC-6 | Security | A record holds no file, folder, project or person name (EX-8), and no network call is made (EX-31). |
| QC-7 | Maintainability | The scan reports 0 dead tags for this FRD at approval. |
| QC-8 | Flexibility | n/a: more commands are a later request (UC-3 to UC-8). |
| QC-9 | Safety | n/a: endangers nobody. |

## Cross-cutting
n/a: the repository keeps no cross-cutting register yet.

## Information
Reads: the project configuration, the documents status lists and which are suspect, the repository's root commits, the timings file. Keeps: the six fields of FR-CHAIN-17-3.

## Open questions
None.

## Acceptance criteria
Generated from the examples, decision table and states; never edited by hand.

- **AC-1** (EX-1): Given `timings` is true, the chain has 20 documents, 3 of them suspect, when `drift` runs, then one record is added with command drift, documents 20 and suspect 3, and `drift` still fails for the 3.
- **AC-2** (EX-2): Given The project configuration has no key `timings`, when `drift`, `approve`, `clear` and `spec` run, then no timings file exists.
- **AC-3** (EX-3): Given The key `timings` is the text "yes", then the number 1, then the text "true", when `drift` runs each time, then no timings file exists.
- **AC-4** (EX-4): Given `timings` is true, when `status` runs, then `check.ts timings` runs, then no record is added by either.
- **AC-5** (EX-5): Given `timings` is true, the chain has 16 documents, 4 of them suspect, when `clear` runs on one of them, then one record is added with command clear, documents 16 and suspect 3.
- **AC-6** (EX-6): Given `timings` is true, the chain has 16 documents, 2 suspect, and the parent of the document is not approved, when `approve` runs on it and is refused, then one record is added with command approve, documents 16 and suspect 2, and the refusal and its exit code are unchanged.
- **AC-7** (EX-7): Given `timings` is true and the spec has a failing check, when `spec` runs and fails, then one record is added with command spec, and the failure and its exit code are unchanged.
- **AC-8** (EX-8): Given `timings` is true, the project folder is named larder with a document PRD.md, when `approve` runs on that document, then neither "larder" nor "PRD" appears anywhere in the record.
- **AC-9** (EX-9): Given `timings` is true and the chain has 20 documents, none suspect, when `approve` runs, then the record holds the end time in UTC to the second, approve, its duration in milliseconds, 20, 0 and an 8-character mark.
- **AC-10** (EX-10): Given Two repositories with different first commits share one timings file, when each runs `drift`, then the two records carry different marks.
- **AC-11** (EX-11): Given Two clones of one repository, and one clone has one more commit, when each runs `drift`, then the two records carry the same mark, the first 8 characters of the oldest root commit id.
- **AC-12** (EX-12): Given `timings` is true and the repository has no commit, when `drift` runs, then no record is added.
- **AC-13** (EX-13): Given `timings` is true and the repository is a shallow clone, when `drift` runs, then no record is added.
- **AC-14** (EX-14): Given `timings` is true, the home folder is `<tmp>/home` and SCRIPTORIUM_TIMINGS_FILE is not set, when `spec` runs on a spec of a chain of 20 documents, none suspect, then `<tmp>/home/.scriptorium/timings.log` holds one record with command spec, documents 20 and suspect 0.
- **AC-15** (EX-15): Given The setting names `<tmp>/logs/t.log`, outside the repository, when `spec` runs, then the record is in `<tmp>/logs/t.log`.
- **AC-16** (EX-16): Given The setting names `<tmp>/repo/logs/t.log` and the chain has no drift, when `drift` runs, then no file is created there, it exits 0 and prints "timings: <tmp>/repo/logs/t.log is inside the repository; set a path outside it".
- **AC-17** (EX-17): Given The setting names `<tmp>/repo-logs/t.log`, a sibling folder, when `drift` runs, then the record is written there.
- **AC-18** (EX-18): Given The setting names `<tmp>/repo-logs/../repo/t.log`, when `drift` runs, then no file is created and it prints the "inside the repository" line with that path.
- **AC-19** (EX-19): Given The setting names a folder that exists, and the chain has no drift, when `drift` runs, then it exits 0 and prints "timings: could not write <that path>; check that it is a writable file".
- **AC-20** (EX-20): Given The setting names `<tmp>/f.txt/t.log` where f.txt is a regular file, and `approve` of a valid document would pass, when `approve` runs, then it approves, exits 0 and prints the "could not write" line with that path.
- **AC-21** (EX-21): Given The file holds 3 drift records of a 20-document chain lasting 1000, 2000 and 9000 ms, when `check.ts timings` runs, then it prints "drift, 0-25 documents, runs 3, median 2000 ms, longest 9000 ms".
- **AC-22** (EX-22): Given Drift records of 1000 ms exist for chains of 0, 25, 26, 100 and 101 documents, when `check.ts timings` runs, then it prints "drift, 0-25 documents, runs 2, median 1000 ms, longest 1000 ms", then "drift, 26-100 documents, runs 2, median 1000 ms, longest 1000 ms", then "drift, over 100 documents, runs 1, median 1000 ms, longest 1000 ms".
- **AC-23** (EX-23): Given Two drift records of 1000 and 2001 ms for a 20-document chain, when `check.ts timings` runs, then it prints a median of 1500 ms.
- **AC-24** (EX-24): Given Mark aaaaaaaa has records with suspect 0 at 2026-12-20T10:00:00Z, 12 at 10:05:00Z, 4 at 10:20:00Z and 0 at 10:45:00Z, and mark bbbbbbbb has suspect 0 at 10:10:00Z, when `check.ts timings` runs, then it prints "re-approval aaaaaaaa, 40 min, highest suspect 12" and no re-approval line for bbbbbbbb.
- **AC-25** (EX-25): Given Mark aaaaaaaa has suspect 12 at 10:00:00Z, 0 at 10:30:00Z, 5 at 11:00:00Z and 0 at 11:20:00Z, when `check.ts timings` runs, then it prints "re-approval aaaaaaaa, 30 min, highest suspect 12" then "re-approval aaaaaaaa, 20 min, highest suspect 5".
- **AC-26** (EX-26): Given Mark aaaaaaaa has a record with suspect 12 and then one with suspect 0, both at 10:00:00Z, in that file order, when `check.ts timings` runs, then it prints "re-approval aaaaaaaa, 0 min, highest suspect 12".
- **AC-27** (EX-27): Given Mark aaaaaaaa has suspect 0 at 10:00:00Z, 9 at 10:05:00Z and 15 at 10:20:00Z, when `check.ts timings` runs, then it prints "re-approval aaaaaaaa, open, highest suspect 15".
- **AC-28** (EX-28): Given The file holds one valid record, the entry "abc", a record with no mark, a record with documents 20 and suspect 21, and a blank line, when `check.ts timings` runs, then it summarizes the one valid record and prints "timings: skipped 3 entries".
- **AC-29** (EX-29): Given No timings file exists, then a file that holds only the entry "abc", when `check.ts timings` runs each time, then each time it prints "timings: no records" and exits 0, and the second time it also prints "timings: skipped 1 entries".
- **AC-30** (EX-30): Given `timings` is true and every network call is made to throw and is counted, when `drift`, `approve`, `clear` and `spec` run, then each ends with the result it has without timings and writes its record.
- **AC-31** (EX-31): Given The same calls are counted, when the same four commands and `check.ts timings` run, then the count of network calls is 0.
