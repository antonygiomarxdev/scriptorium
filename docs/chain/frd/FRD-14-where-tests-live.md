# FRD-14: One list of where the tests are

Status: Approved (2026-12-04)
Approval: content SWAGWikHbyU5; rests on ../PRD.md ml-3mwDvadhP

## Summary

The gate, trace, the graph and the hooks read `covers:` tags from one list of the project's test files: the files git lists, tracked or not ignored, that the test-file rule accepts, at any depth. The gate, trace and the document check hook read the whole list at every format; below format 6 a dead tag only the list finds is a warning. The graph and the coverage scan read it from format 6, and the root `test/` and `tests/` below that. A project with only a root `test/` behaves as today.

Last change: 2026-12-04, first draft for the owner, answering REQ-47 (D-56)

One feature of the [slice PRD](../PRD.md). No technology names. Every row has an id; tests, specs and review findings cite the ids.

## Why
[REQ-47](../../requests/REQ-47-where-tests-live.md), accepted with D-56: in a monorepo the tests sit in nested folders, the gate already treats them as tests, but their tags were never read, so it refused files with "write the tests first". It sits beside [FRD-04](FRD-04-gate-before-code.md), which holds the gate, and [FRD-01](FRD-01-drift-trace-history.md), which holds trace; a new FRD keeps both approved.

## Requirements covered
R-CHAIN-15, R-CHAIN-23.

## Behavior

| ID | Pattern | Requirement |
|---|---|---|
| FR-CHAIN-14-1 | always | The system shall keep one list of the test files of a project: the files git lists, tracked or not ignored, that the test-file rule accepts at any depth, or, where the project is not a git repository, every file under its root except those in node_modules and .git that the rule accepts. |
| FR-CHAIN-14-2 | WHEN | WHEN the edit hook or the pre-commit gate looks for the tags of the rows a spec quotes, the system shall read them from the list, whatever format the project is pinned to. |
| FR-CHAIN-14-3 | WHEN | WHEN trace is asked with no folder and the project is pinned to format 6 or later, the system shall read the tags from the list; below format 6 it shall read the root test and tests folders as before. |
| FR-CHAIN-14-4 | IF | IF a tag in a file outside the root test and tests folders names an id no FRD defines THEN trace shall fail it as a dead tag at format 6 or later, and below it print it as a warning and pass. |
| FR-CHAIN-14-5 | WHEN | WHEN status, impact or independent specs build the graph and the project is pinned to format 6 or later, the system shall read the tags from the list, so a spec whose rows are tagged in a nested folder is built; below format 6 it shall read the root test folder as before. |
| FR-CHAIN-14-6 | WHEN | WHEN the document check hook runs trace, or the coverage scan of a migration runs, the system shall use the same list and the same format rule as trace. |
| FR-CHAIN-14-7 | WHEN | WHEN trace is given one or more folders, the system shall read exactly those. |

## Rules and examples

| Rule | Text | Covers |
|---|---|---|
| RULE-1 | The test files of a project are one list: what git lists and the test-file rule accepts, with no configuration. | FR-CHAIN-14-1 |
| RULE-2 | The gate reads the whole list at every format, because reading more tags only removes refusals. | FR-CHAIN-14-2 |
| RULE-3 | Trace and the hook read the whole list at every format, and below format 6 what only the list finds is a warning; the graph and the coverage scan read the whole list from format 6 and the root folders below it. | FR-CHAIN-14-3, FR-CHAIN-14-4, FR-CHAIN-14-5, FR-CHAIN-14-6 |
| RULE-4 | Folders given to trace are read as given, and a project with only a root test folder sees no change. | FR-CHAIN-14-7 |

| Example | Rule | Kind | Given | When | Then |
|---|---|---|---|---|---|
| EX-1 | RULE-1 | positive | Tracked files apps/x/test/a.test.ts, packages/y/src/b.spec.ts, test/c.test.ts and src/app.ts | the list is asked for | it holds the first three and not src/app.ts |
| EX-2 | RULE-1 | boundary | A file node_modules/p/test/d.test.ts that .gitignore leaves out | the list is asked for | it does not hold it |
| EX-3 | RULE-1 | boundary | A test file test/e.test.ts just created, not added to git and not ignored | the list is asked for | it holds it |
| EX-4 | RULE-1 | boundary | A folder that is not a git repository, with test/a.test.ts and node_modules/p/x.test.ts | the list is asked for | it holds test/a.test.ts and not the other |
| EX-5 | RULE-2 | positive | An approved spec rests on an FRD, quotes EX-1 and names apps/x/src/a.ts, and apps/x/test/a.test.ts holds the tag for FRD-01 EX-1 | the agent edits apps/x/src/a.ts | the edit goes ahead |
| EX-6 | RULE-2 | negative | The same, and no file holds the tag | the agent edits apps/x/src/a.ts | it is refused with "write the tests first: FRD-01/EX-1" |
| EX-7 | RULE-2 | boundary | The same as EX-5, and the project is pinned to format 5 | the agent edits apps/x/src/a.ts | the edit goes ahead |
| EX-8 | RULE-3 | positive | The project is pinned to format 6, and the only tags are in apps/x/test/a.test.ts, covering every approved example | trace runs with no folder | it passes and reports no uncovered example |
| EX-9 | RULE-3 | negative | The project is pinned to format 6, and apps/x/test/a.test.ts tags FRD-01 EX-99, which no FRD defines | trace runs with no folder | it fails and names the tag as dead |
| EX-10 | RULE-3 | boundary | The same, and the project is pinned to format 5 | trace runs with no folder | it passes and prints the dead tag as a warning |
| EX-11 | RULE-3 | positive | The project is pinned to format 6, and every row an approved spec quotes is tagged only in apps/x/test/a.test.ts | status runs | the spec is built |
| EX-12 | RULE-3 | boundary | The same, and the project is pinned to format 5 | status runs | the spec is not built |
| EX-13 | RULE-3 | positive | The project is pinned to format 5 and has tests only under apps/x/test | the document check hook runs trace | trace runs and is not skipped |
| EX-14 | RULE-3 | boundary | The project is pinned to format 5, and apps/x/test/a.test.ts holds a dead tag | the migration to format 6 is run as a dry run | it lists the dead tag as failing under format 6 |
| EX-15 | RULE-4 | positive | A project with tests in apps/x/test and in test/, and one folder given | trace runs with that folder | it reads only the files of that folder |
| EX-16 | RULE-4 | boundary | A project with only a root test folder | the gate and trace run | their output is the same as before this change |

## Decision table
n/a: each rule is one condition; the examples cover them.

## States
n/a: nothing here keeps state; the list is read on each run.

## Invariants
n/a: the repository keeps no invariants register yet; RULE-1 to RULE-4 are covered by the examples.

## Quality criteria

| ID | Characteristic (ISO/IEC 25010) | Criterion |
|---|---|---|
| QC-1 | Functional suitability | All 16 examples pass in the test run: 16 of 16, and the scan reports 0 uncovered examples of this FRD. |
| QC-2 | Performance efficiency | The list is read once per run, and a test counts the calls rather than the time (D-50). |
| QC-3 | Compatibility | The list holds paths with forward slashes on Windows and Linux, asserted in EX-1. |
| QC-4 | Interaction capability | n/a: the refusal message of the gate is unchanged. |
| QC-5 | Reliability | n/a: a wrong list only changes which tags are seen. |
| QC-6 | Security | n/a: it reads files inside the project only. |
| QC-7 | Maintainability | The scan reports 0 dead tags and 0 uncovered examples for this FRD at approval. |
| QC-8 | Flexibility | n/a: nothing here is configured (D-56). |
| QC-9 | Safety | n/a: endangers nobody. |

## Cross-cutting
n/a: the repository keeps no cross-cutting register yet.

## Information
Reads: the file list of the git repository, the tags in the test files, the format pin.

## Open questions
None.

## Acceptance criteria
Generated from the examples, decision table and states; never edited by hand.

- **AC-1** (EX-1): Given Tracked files apps/x/test/a.test.ts, packages/y/src/b.spec.ts, test/c.test.ts and src/app.ts, when the list is asked for, then it holds the first three and not src/app.ts.
- **AC-2** (EX-2): Given A file node_modules/p/test/d.test.ts that .gitignore leaves out, when the list is asked for, then it does not hold it.
- **AC-3** (EX-3): Given A test file test/e.test.ts just created, not added to git and not ignored, when the list is asked for, then it holds it.
- **AC-4** (EX-4): Given A folder that is not a git repository, with test/a.test.ts and node_modules/p/x.test.ts, when the list is asked for, then it holds test/a.test.ts and not the other.
- **AC-5** (EX-5): Given An approved spec rests on an FRD, quotes EX-1 and names apps/x/src/a.ts, and apps/x/test/a.test.ts holds the tag for FRD-01 EX-1, when the agent edits apps/x/src/a.ts, then the edit goes ahead.
- **AC-6** (EX-6): Given The same, and no file holds the tag, when the agent edits apps/x/src/a.ts, then it is refused with "write the tests first: FRD-01/EX-1".
- **AC-7** (EX-7): Given The same as EX-5, and the project is pinned to format 5, when the agent edits apps/x/src/a.ts, then the edit goes ahead.
- **AC-8** (EX-8): Given The project is pinned to format 6, and the only tags are in apps/x/test/a.test.ts, covering every approved example, when trace runs with no folder, then it passes and reports no uncovered example.
- **AC-9** (EX-9): Given The project is pinned to format 6, and apps/x/test/a.test.ts tags FRD-01 EX-99, which no FRD defines, when trace runs with no folder, then it fails and names the tag as dead.
- **AC-10** (EX-10): Given The same, and the project is pinned to format 5, when trace runs with no folder, then it passes and prints the dead tag as a warning.
- **AC-11** (EX-11): Given The project is pinned to format 6, and every row an approved spec quotes is tagged only in apps/x/test/a.test.ts, when status runs, then the spec is built.
- **AC-12** (EX-12): Given The same, and the project is pinned to format 5, when status runs, then the spec is not built.
- **AC-13** (EX-13): Given The project is pinned to format 5 and has tests only under apps/x/test, when the document check hook runs trace, then trace runs and is not skipped.
- **AC-14** (EX-14): Given The project is pinned to format 5, and apps/x/test/a.test.ts holds a dead tag, when the migration to format 6 is run as a dry run, then it lists the dead tag as failing under format 6.
- **AC-15** (EX-15): Given A project with tests in apps/x/test and in test/, and one folder given, when trace runs with that folder, then it reads only the files of that folder.
- **AC-16** (EX-16): Given A project with only a root test folder, when the gate and trace run, then their output is the same as before this change.
