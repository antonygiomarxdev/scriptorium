# FRD-10: Specs checked against the code

Status: Approved (2026-12-17)
Approval: content 5hnft9eFJJaL; rests on ../PRD.md snoj6U6VBf57

## Summary

The spec check fails a path a spec names that is not a tracked file of the repository, unless a Files row of the spec creates or deletes it or the spec is built, and it names a tracked file ending with the rejected path when one exists; it also fails a call in one spec's Build block whose argument count differs from the declaration of the same function, method or constructor in a sibling spec of the same folder.

Last change: 2026-12-16, a built spec and a Files row marked Delete are exempt from the tracked-path rule, and a rejected path names a tracked file ending with it (REQ-53, D-61); a spec whose Rows quote no FRD example id counts as built for it (REQ-55, D-64)

One feature of the [slice PRD](../PRD.md). No technology names. Every row has an id; tests, specs and review findings cite the ids.

## Why
[REQ-14](../../requests/REQ-14-specs-checked-against-code.md).

## Requirements covered
R-CHAIN-39.

## Behavior

| ID | Pattern | Requirement |
|---|---|---|
| FR-CHAIN-10-1 | IF | IF a path named in a spec's Files, Tests first or Done section is not a tracked file of the repository and no Files row of the spec marks it Create, THEN the spec check shall fail and name the path. |
| FR-CHAIN-10-2 | IF | IF a function, method or constructor declared in one spec's Build block is called in another spec's Build block in the same specs folder with a different number of arguments, THEN the spec check shall fail and name both specs and both counts. |
| FR-CHAIN-10-3 | WHERE | WHERE a project is pinned to a format before the one that adds these rules, the spec check shall print each such failure as a warning and pass. |
| FR-CHAIN-10-4 | IF | IF a spec is built (every row it quotes carries a covers tag in a test committed on the default branch) and names a path that is not a tracked file of the repository, THEN the spec check shall not fail that path. |
| FR-CHAIN-10-5 | IF | IF a Files row of a spec marks a path Delete, THEN the spec check shall not fail that path as not a tracked file. |
| FR-CHAIN-10-6 | IF | IF the spec check fails a path that is not a tracked file and a tracked file path ends with "/" and that path, THEN the failure shall name that tracked file. |

## Rules and examples

| Rule | Text | Covers |
|---|---|---|
| RULE-1 | A spec names only files that exist or that it creates. | FR-CHAIN-10-1 |
| RULE-2 | Sibling specs agree on the arguments of what they share. | FR-CHAIN-10-2 |
| RULE-3 | A new rule warns until the project migrates. | FR-CHAIN-10-3 |
| RULE-4 | A built spec is history: the tracked-path rule skips it. | FR-CHAIN-10-4 |
| RULE-5 | A path a Files row deletes is expected to be gone. | FR-CHAIN-10-5 |
| RULE-6 | A rejected path names the tracked file it was probably meant to be. | FR-CHAIN-10-6 |

| Example | Rule | Kind | Given | When | Then |
|---|---|---|---|---|---|
| EX-1 | RULE-1 | negative | A spec has the Files row "test/restore-record.test.ts, Change" and the tracked file is test/withdraw-restore-record.test.ts | the spec check runs | it fails with "test/restore-record.test.ts is not a tracked file" |
| EX-2 | RULE-1 | positive | A spec names test/new-thing.test.ts in Tests first and has the Files row "test/new-thing.test.ts, Create" | the spec check runs | it reports nothing for that path |
| EX-3 | RULE-1 | negative | A spec names test/old.test.ts only in its Done command, and no such file is tracked | the spec check runs | it fails with "test/old.test.ts is not a tracked file" |
| EX-4 | RULE-2 | negative | SPEC-01-48 declares "new RecordsReader(a, b, c, d)" in its Build block and SPEC-01-35 calls "new RecordsReader(x, y)" in its Build block | the spec check runs on SPEC-01-35 | it fails naming SPEC-01-48, SPEC-01-35, 4 and 2 |
| EX-5 | RULE-2 | positive | Both specs use RecordsReader with 4 arguments | the spec check runs | it reports nothing for RecordsReader |
| EX-6 | RULE-3 | boundary | The project is pinned to format 3 and a spec names a path that is not tracked | the spec check runs | it passes and prints the failure as a warning |
| EX-7 | RULE-3 | positive | The project is pinned to the format that adds these rules and every path its specs name is tracked or created | the spec check runs | it passes with no warning |
| EX-8 | RULE-4 | positive | A built spec has a Files row "src/gone.ts, Change" and the path is not tracked | the spec check runs | it reports nothing for src/gone.ts |
| EX-9 | RULE-4 | negative | A spec whose quoted rows are not all covered has the same Files row and the path is not tracked | the spec check runs | it fails with "src/gone.ts is not a tracked file" |
| EX-10 | RULE-5 | positive | A Files row marks "src/old.ts, Delete" and names src/old.ts in Tests first, and the path is not tracked | the spec check runs | it reports nothing for src/old.ts |
| EX-11 | RULE-5 | negative | A Files row marks "src/old.ts, Change" and the path is not tracked | the spec check runs | it fails with "src/old.ts is not a tracked file" |
| EX-12 | RULE-6 | positive | A spec names src/x.ts and git tracks apps/mobile/src/x.ts | the spec check runs | it fails with "src/x.ts is not a tracked file; apps/mobile/src/x.ts is" |
| EX-13 | RULE-6 | boundary | A spec names src/x.ts and no tracked file ends with it | the spec check runs | it fails with "src/x.ts is not a tracked file" and names no other file |
| EX-14 | RULE-4 | boundary | A spec rests on its parent, its Rows quote no id of an FRD example (only a prose row), and it names src/gone.ts, which is not tracked | the spec check runs | it reports nothing for src/gone.ts |

## Decision table
n/a: each rule is one condition; the examples cover them.

## States
n/a: nothing here keeps state.

## Invariants
n/a: the repository keeps no invariants register yet; the rules are covered by the examples.

## Quality criteria

| ID | Characteristic (ISO/IEC 25010) | Criterion |
|---|---|---|
| QC-1 | Functional suitability | All examples pass, and the scan reports 0 uncovered ids of this FRD. |
| QC-2 | Performance efficiency | The spec check on 130 specs takes under 5 s, measured in the tests. |
| QC-3 | Compatibility | n/a: it reads the repository only. |
| QC-4 | Interaction capability | Every failure names the spec, the path or the symbol, and the counts. |
| QC-5 | Reliability | n/a: a wrong result only fails a check or a report. |
| QC-6 | Security | n/a: it reads files inside the project only. |
| QC-7 | Maintainability | The scan reports 0 dead tags and 0 uncovered ids for this FRD at approval. |
| QC-8 | Flexibility | n/a: nothing here is configured. |
| QC-9 | Safety | n/a: endangers nobody. |

## Cross-cutting
n/a: the repository keeps no cross-cutting register yet.

## Information
A spec, its sections Files, Tests first, Done and Build, the tracked files of the repository, and the specs of the same folder.

## Open questions
None.

## Acceptance criteria
Generated from the examples, decision table and states; never edited by hand.

- **AC-1** (EX-1): Given A spec has the Files row "test/restore-record.test.ts, Change" and the tracked file is test/withdraw-restore-record.test.ts, when the spec check runs, then it fails with "test/restore-record.test.ts is not a tracked file".
- **AC-2** (EX-2): Given A spec names test/new-thing.test.ts in Tests first and has the Files row "test/new-thing.test.ts, Create", when the spec check runs, then it reports nothing for that path.
- **AC-3** (EX-3): Given A spec names test/old.test.ts only in its Done command, and no such file is tracked, when the spec check runs, then it fails with "test/old.test.ts is not a tracked file".
- **AC-4** (EX-4): Given SPEC-01-48 declares "new RecordsReader(a, b, c, d)" in its Build block and SPEC-01-35 calls "new RecordsReader(x, y)" in its Build block, when the spec check runs on SPEC-01-35, then it fails naming SPEC-01-48, SPEC-01-35, 4 and 2.
- **AC-5** (EX-5): Given Both specs use RecordsReader with 4 arguments, when the spec check runs, then it reports nothing for RecordsReader.
- **AC-6** (EX-6): Given The project is pinned to format 3 and a spec names a path that is not tracked, when the spec check runs, then it passes and prints the failure as a warning.
- **AC-7** (EX-7): Given The project is pinned to the format that adds these rules and every path its specs name is tracked or created, when the spec check runs, then it passes with no warning.
- **AC-8** (EX-8): Given A built spec has a Files row "src/gone.ts, Change" and the path is not tracked, when the spec check runs, then it reports nothing for src/gone.ts.
- **AC-9** (EX-9): Given A spec whose quoted rows are not all covered has the same Files row and the path is not tracked, when the spec check runs, then it fails with "src/gone.ts is not a tracked file".
- **AC-10** (EX-10): Given A Files row marks "src/old.ts, Delete" and names src/old.ts in Tests first, and the path is not tracked, when the spec check runs, then it reports nothing for src/old.ts.
- **AC-11** (EX-11): Given A Files row marks "src/old.ts, Change" and the path is not tracked, when the spec check runs, then it fails with "src/old.ts is not a tracked file".
- **AC-12** (EX-12): Given A spec names src/x.ts and git tracks apps/mobile/src/x.ts, when the spec check runs, then it fails with "src/x.ts is not a tracked file; apps/mobile/src/x.ts is".
- **AC-13** (EX-13): Given A spec names src/x.ts and no tracked file ends with it, when the spec check runs, then it fails with "src/x.ts is not a tracked file" and names no other file.
- **AC-14** (EX-14): Given A spec rests on its parent, its Rows quote no id of an FRD example (only a prose row), and it names src/gone.ts, which is not tracked, when the spec check runs, then it reports nothing for src/gone.ts.
