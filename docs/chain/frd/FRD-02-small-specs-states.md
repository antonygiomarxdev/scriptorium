# FRD-02: Small specs, superseded documents and required changesets

Status: Approved (2026-12-04)
Approval: content eyo8mK3md94c; rests on ../PRD.md ml-3mwDvadhP

## Summary

A spec is one agent run: it names its parent, quotes the rows it builds verbatim, touches at most three files and has one done command, so a small model needs nothing else. Work that is not product rests on a TP, an ADR, a registry or an accepted request. A replaced document says what replaced it and the checks stop demanding from it. Where Changesets is used, a commit that changes code without a changeset fails. Status computes whether a spec is pending, started or built from the tests that cover its rows, and a spec is built only when those tests are committed on the default branch; a built spec is history that the quote check skips; the gate that takes no edit from it is in FRD-04.

Last change: 2026-12-04, draft for the owner: a fix spec leaves a property test, and the invariant, spec, review and fix skills carry the discipline of REQ-38 (FR-CHAIN-02-16 to FR-CHAIN-02-20, RULE-10 to RULE-12, EX-39 to EX-48, D-51); before that 2026-11-26, built needs the tags in tests committed on the default branch (4A, D-41, EX-36 to EX-38), spec states computed from covers tags, verify runs done commands in CI, a built spec is skipped by the quote check, the format is named 6, and the gate row moved to FRD-04 (D-39, D-40); before that 2026-11-20, paths and done commands behave the same on Windows and Linux, with one path helper and no branch on the system (RULE-7, EX-21 to EX-25)

One feature of the [slice PRD](../PRD.md). No technology names. Every row has an id; tests, specs and review findings cite the ids.

## Why
[REQ-1](../../requests/REQ-1-small-specs.md) and [REQ-2](../../requests/REQ-2-document-states.md), with the mechanism in L-15 of [the decision inbox](../../DECISIONS.md). The spec states and the built spec answer [REQ-32](../../requests/REQ-32-a-built-spec-says-it-is-built.md) (D-39); D-40 holds the build picks.

## Requirements covered
R-CHAIN-26, R-CHAIN-27, R-CHAIN-28, R-CHAIN-29.

## Behavior

| ID | Pattern | Requirement |
|---|---|---|
| FR-CHAIN-02-1 | IF | IF a spec has no Rests on line, or it names a file that does not exist or is not an FRD, TP, ADR, request or registry, THEN the check shall fail it. |
| FR-CHAIN-02-2 | IF | IF a quoted row of a spec that is not built is not found verbatim in the document it is quoted from THEN the check shall fail it and name the row. |
| FR-CHAIN-02-3 | IF | IF the ids under Tests first differ from the ids of the quoted rows THEN the check shall fail the spec and name the ids that differ. |
| FR-CHAIN-02-4 | IF | IF a spec has more than 80 lines, more than 3 rows in Files, or other than one command in Done when, THEN the check shall fail it. |
| FR-CHAIN-02-5 | WHEN | WHEN excerpt is asked for ids of a document, the system shall print the row lines whose first cell is each id, in the order asked. |
| FR-CHAIN-02-6 | WHEN | WHEN done is asked for an approved spec, the system shall run its Done when command and exit with its code; for a spec not approved it shall fail without running it. Status shall only read, and shall never run a Done when command unless it is asked to verify. |
| FR-CHAIN-02-12 | always | Status shall show each approved spec as pending when no row it quotes carries a covers tag, built when every row it quotes carries a covers tag in a test already committed on the default branch, and started otherwise, including when the tags are only in uncommitted tests or only on a branch other than the default branch; the state is computed from the tags and never written in the spec, and a waiver does not count. |
| FR-CHAIN-02-13 | WHEN | WHEN status is asked to verify, the system shall run the Done when command of each built spec and fail naming the spec and its command when one exits other than 0; it is meant for the continuous-integration run. |
| FR-CHAIN-02-15 | WHERE | WHERE a project is pinned to a format before 6, the one that adds spec states, the checks shall print each failure as a warning and pass. |
| FR-CHAIN-02-7 | IF | IF a document says it is superseded by a path that does not exist THEN status shall fail it. |
| FR-CHAIN-02-8 | IF | IF an approved document rests on a superseded one THEN status shall fail it. |
| FR-CHAIN-02-9 | always | The drift check and the coverage scan shall skip superseded documents. |
| FR-CHAIN-02-11 | always | Every path the checks print or write shall use forward slashes, every path read from a document shall resolve the same with either slash, and a done command shall run with the same shell rules on every system; no check branches on the operating system. |
| FR-CHAIN-02-10 | IF | IF a project has a changesets configuration and a commit stages a file outside the documents, the tests and the changesets folder without staging a new changeset THEN the pre-commit check shall fail it. |
| FR-CHAIN-02-16 | WHERE | WHERE a spec carries a "Fix of:" line naming its request, is approved and is built, the trace scan shall fail it unless a test tags one of the rows it quotes with a property tag, written "property:" and an id in the form of a covers tag; a spec without that line is not held to this. |
| FR-CHAIN-02-17 | WHERE | WHERE a project is pinned to a format before 6, the one that adds the rule of FR-CHAIN-02-16, the scan shall print the failure of that rule as a warning and pass. |
| FR-CHAIN-02-18 | always | The invariant skill shall have a pass that lists the invariants the code assumes, writes each as an INVARIANTS row with its check, and attacks each with a property test that holds or yields a counterexample. |
| FR-CHAIN-02-19 | always | The spec and review skills shall refuse a test whose expected value is computed the way the code computes it; expected values come from literals or the FRD example. |
| FR-CHAIN-02-20 | always | The fix skill shall start with one command that reproduces the symptom and fails, rank three to five causes each with a prediction, test one variable at a time, and end with the regression test watched failing. |

## Rules and examples

| Rule | Text | Covers |
|---|---|---|
| RULE-1 | A spec names one existing parent of an allowed kind; registries count as approved. | FR-CHAIN-02-1 |
| RULE-2 | A spec's rows are quoted, never retold, and its tests are exactly those rows. | FR-CHAIN-02-2, FR-CHAIN-02-3, FR-CHAIN-02-5 |
| RULE-3 | A spec fits one agent run: 80 lines, 3 files, one done command. | FR-CHAIN-02-4 |
| RULE-4 | Done is computed by running the command of an approved spec, never written. | FR-CHAIN-02-6 |
| RULE-5 | A superseded document points to an existing replacement, nothing approved rests on it, and drift and coverage skip it. | FR-CHAIN-02-7, FR-CHAIN-02-8, FR-CHAIN-02-9 |
| RULE-6 | A code change carries a changeset where the project uses Changesets. | FR-CHAIN-02-10 |
| RULE-7 | A check gives the same output and the same result on Windows and Linux. | FR-CHAIN-02-11 |
| RULE-8 | A spec is pending, started or built by the covers tags of its rows alone, built only when every tag is in a test committed on the default branch, never by a stamp or a waiver, and its done command runs only when verify is asked. | FR-CHAIN-02-12, FR-CHAIN-02-13, FR-CHAIN-02-15 |
| RULE-9 | A built spec is history: the quote check skips it. The gate takes no edit from it, in FRD-04. | FR-CHAIN-02-2 |
| RULE-10 | A closed fix leaves a test that tries the neighbors of its example, not only the example; only a spec that says it is a fix is held to this, so no earlier spec is rewritten. | FR-CHAIN-02-16, FR-CHAIN-02-17 |
| RULE-11 | A test's expected value comes from outside the code under test. | FR-CHAIN-02-19 |
| RULE-12 | The skills that guide agents carry the discipline of REQ-38 in their text, and a text test holds it there. | FR-CHAIN-02-18, FR-CHAIN-02-20 |

| Example | Rule | Kind | Given | When | Then |
|---|---|---|---|---|---|
| EX-1 | RULE-1 | positive | A spec says "Rests on: ../../CHECKS.md" and that file exists | the check runs | the parent passes as approved |
| EX-2 | RULE-1 | negative | A spec has no Rests on line | the check runs | it fails with "no Rests on line" |
| EX-3 | RULE-1 | negative | A spec says "Rests on: ../tp/TP-09-x.md" and no such file exists | the check runs | it fails and names ../tp/TP-09-x.md |
| EX-4 | RULE-2 | positive | A spec quotes the EX-4 row of its FRD exactly | the check runs | the quote passes |
| EX-5 | RULE-2 | negative | A spec quotes the EX-4 row with "5 places" changed to "6 places" | the check runs | it fails with "quoted row not found" and names the row |
| EX-6 | RULE-2 | negative | Rows hold EX-4 and EX-5 and Tests first names EX-4 only | the check runs | it fails and names EX-5 |
| EX-7 | RULE-2 | positive | An FRD defines EX-4 and EX-5 | excerpt is asked for EX-5 and EX-4 | the EX-5 row prints, then the EX-4 row, byte for byte |
| EX-8 | RULE-2 | negative | An FRD defines no EX-9 | excerpt is asked for EX-9 | it fails and names EX-9 |
| EX-9 | RULE-3 | positive | A spec has 80 lines and 3 rows in Files | the check runs | it passes |
| EX-10 | RULE-3 | negative | A spec has 4 rows in Files | the check runs | it fails with "4 files, over 3" |
| EX-11 | RULE-3 | negative | A spec's Done when holds two commands | the check runs | it fails with "Done when needs exactly one command" |
| EX-12 | RULE-4 | positive | An approved spec's Done when is a command that exits 0 | done runs | it exits 0 |
| EX-13 | RULE-4 | negative | A spec is a draft | done runs | it fails with "not approved" and the command does not run |
| EX-14 | RULE-5 | negative | A TP says "Status: Superseded by TP-04-new.md (2026-11-20)" and no TP-04-new.md exists | status runs | it fails and names TP-04-new.md |
| EX-15 | RULE-5 | negative | An approved spec rests on a superseded TP | status runs | it fails and names the superseded TP |
| EX-16 | RULE-5 | positive | An FRD is superseded and its examples have no tests | the coverage scan runs | it passes |
| EX-17 | RULE-6 | negative | The project has a changesets configuration and a commit stages scripts/check.ts only | pre-commit runs | it fails and says to add a changeset |
| EX-18 | RULE-6 | positive | The same commit also stages a new changeset file | pre-commit runs | it passes |
| EX-19 | RULE-6 | boundary | A commit stages only documents and tests | pre-commit runs | it passes without a changeset |
| EX-20 | RULE-6 | boundary | The project has no changesets configuration | pre-commit runs on a code change | the rule does not apply |
| EX-21 | RULE-7 | negative | On Windows, approved FRD-02 in slice chain has an example no test tags | the coverage scan runs | the failure names chain/frd/FRD-02-small-specs-states.md with forward slashes and no backslash |
| EX-22 | RULE-7 | positive | On Windows, an approved spec's Done when is "bun test test/*.test.ts" | done runs | the glob expands as it does on Linux and the command exits 0 |
| EX-23 | RULE-7 | negative | On Windows, an approved spec rests on a superseded TP | status runs | the failure names both documents with forward slashes |
| EX-24 | RULE-7 | positive | A spec says "Rests on: ..\tp\TP-01-x.md" and that file exists | the check runs on Windows and on Linux | the parent resolves on both |
| EX-25 | RULE-7 | negative | A script tests the operating system, or turns backslashes into slashes outside the one path helper | the tests run | they fail and name the script and line |
| EX-26 | RULE-8 | positive | An approved spec quotes EX-1 and EX-2 of its FRD and no test tags either | status runs | it shows the spec as pending |
| EX-27 | RULE-8 | boundary | The same spec, and a test tags EX-1 only | status runs | it shows the spec as started |
| EX-28 | RULE-8 | positive | The same spec, and tests committed on the default branch tag EX-1 and EX-2 | status runs | it shows the spec as built |
| EX-36 | RULE-8 | negative | The same spec, and the tags of EX-1 and EX-2 are only in a test file that is not committed | status runs | it shows the spec as started, not built |
| EX-38 | RULE-8 | negative | The same spec, and its FRD lists EX-1 and EX-2 in its Coverage waivers with reasons, and no test tags either | status runs | it shows the spec as pending, not built: a waiver does not count |
| EX-37 | RULE-8 | negative | The same spec, and the tags of EX-1 and EX-2 are committed only on a branch other than the default branch | status runs | it shows the spec as started, not built |
| EX-29 | RULE-8 | negative | An approved spec says "Built: yes" in its text and no test tags its rows | status runs | it shows the spec as pending and ignores the line |
| EX-30 | RULE-8 | positive | A built spec's Done when is a command that exits 0 | status runs with verify | it passes |
| EX-31 | RULE-8 | negative | A built spec's Done when is "bun test test/x.test.ts" and the command exits 1 | status runs with verify | it fails naming the spec and "bun test test/x.test.ts" |
| EX-32 | RULE-8 | boundary | A built spec's Done when would exit 1 | status runs without verify | it passes and the command is never run |
| EX-33 | RULE-8 | boundary | The project is pinned to format 5 and a built spec's Done when exits 1 | status runs with verify | it passes and prints the failure as a warning |
| EX-34 | RULE-9 | positive | A built spec quotes the EX-4 row of its FRD, and the row has since changed | the check runs | the quote check reports nothing for that spec |
| EX-35 | RULE-9 | negative | An approved spec that is not built quotes the EX-4 row, and the row has since changed | the check runs | it fails with "quoted row not found" and names the row |
| EX-39 | RULE-10 | negative | An approved spec says "Fix of: REQ-7", quotes EX-1, and the one test that tags EX-1 carries a covers tag only | the trace scan runs | it fails naming the spec and "no property test" |
| EX-40 | RULE-10 | positive | The same spec, and a test also tags EX-1 with a property tag | the trace scan runs | it passes |
| EX-41 | RULE-10 | boundary | The same as EX-39, and the spec has no "Fix of:" line | the trace scan runs | it passes: a spec not marked as a fix is not held to the rule |
| EX-42 | RULE-10 | boundary | The same as EX-39, and the spec quotes EX-2 as well and no test tags EX-2 | the trace scan runs | the fix rule reports nothing, because the spec is not built, and the pending rules decide |
| EX-43 | RULE-10 | boundary | The same as EX-39, and the project is pinned to a format before 6 | the trace scan runs | it passes and prints the failure as a warning |
| EX-44 | RULE-12 | positive | The text of the invariant skill | the text test reads it | it holds the pass that lists assumed invariants, writes them as INVARIANTS rows, and the word "counterexample" |
| EX-45 | RULE-11 | negative | The text of the spec skill and of the review skill | the text test reads them | each refuses a test whose expected value is computed the way the code computes it, and says to take it from a literal or the FRD example |
| EX-46 | RULE-12 | positive | The text of the fix skill | the text test reads it | it holds, in this order: a command that reproduces the symptom, three to five causes ranked with a prediction each, one variable at a time, and the regression test watched failing |
| EX-47 | RULE-11 | positive | The text of the review skill | the text test reads it | it says a test whose expected value is a literal or the FRD example is accepted, as the source of the expected value |
| EX-48 | RULE-12 | negative | A copy of the fix skill text with the regression test watched failing taken out | the text test reads it | it fails and names the missing step |

### Coverage waivers
None.

## Decision table
Which documents a superseded document affects. The first row that matches wins.

| ID | Replacement exists | An approved document rests on it | Result |
|---|---|---|---|
| DT-1 | no | any | Fail: the replacement does not exist |
| DT-2 | yes | yes | Fail: the approved document must rest on the replacement |
| DT-3 | yes | no | Pass; drift and coverage skip it |

## States

```mermaid
stateDiagram-v2
  [*] --> Draft
  Draft --> Approved: approve
  Approved --> Superseded: replaced
  Draft --> Superseded: replaced before approval
```

| ID | Transition | Allowed |
|---|---|---|
| ST-1 | Approved to Superseded | Yes, naming the replacement |
| ST-2 | Superseded to Approved | No: write a new document |

## Invariants
n/a: the repository keeps no invariants register yet; RULE-1 to RULE-12 are covered by the examples.

## Quality criteria

| ID | Characteristic (ISO/IEC 25010) | Criterion |
|---|---|---|
| QC-1 | Functional suitability | All 48 examples pass, and the scan reports 0 uncovered ids of this FRD. |
| QC-2 | Performance efficiency | n/a: the checks read a few files per spec; FRD-01 QC-2 bounds the full run. |
| QC-3 | Compatibility | The quote check passes on both CI systems for a spec and an FRD with CRLF line endings. |
| QC-4 | Interaction capability | Every failure names the spec or document, the row or id, and the fix, asserted in the negative examples. |
| QC-5 | Reliability | done never runs the command of a draft spec, asserted in EX-13. |
| QC-6 | Security | done runs a command written in an approved spec, the same trust as a test script the owner approved; no hook runs it. |
| QC-7 | Maintainability | The scan reports 0 dead tags and 0 uncovered ids for this FRD at approval. |
| QC-8 | Flexibility | n/a: the caps are fixed; lowering them per project is R-CHAIN-6. |
| QC-9 | Safety | n/a: a wrong result delays a change and endangers nobody. |

## Cross-cutting
n/a: the repository keeps no cross-cutting register yet.

## Information
Reads: each spec's Rests on and Quoted from lines, its Rows, Files, Tests first and Done when sections; each document's status line; the staged file list and the changesets folder; the covers tags of the tests, to compute the state of each spec. Keeps nothing new.

## Open questions
None.

## Acceptance criteria
Generated from the examples, decision table and states; never edited by hand.

- **AC-1** (EX-1): Given A spec says "Rests on: ../../CHECKS.md" and that file exists, when the check runs, then the parent passes as approved.
- **AC-2** (EX-2): Given A spec has no Rests on line, when the check runs, then it fails with "no Rests on line".
- **AC-3** (EX-3): Given A spec says "Rests on: ../tp/TP-09-x.md" and no such file exists, when the check runs, then it fails and names ../tp/TP-09-x.md.
- **AC-4** (EX-4): Given A spec quotes the EX-4 row of its FRD exactly, when the check runs, then the quote passes.
- **AC-5** (EX-5): Given A spec quotes the EX-4 row with "5 places" changed to "6 places", when the check runs, then it fails with "quoted row not found" and names the row.
- **AC-6** (EX-6): Given Rows hold EX-4 and EX-5 and Tests first names EX-4 only, when the check runs, then it fails and names EX-5.
- **AC-7** (EX-7): Given An FRD defines EX-4 and EX-5, when excerpt is asked for EX-5 and EX-4, then the EX-5 row prints, then the EX-4 row, byte for byte.
- **AC-8** (EX-8): Given An FRD defines no EX-9, when excerpt is asked for EX-9, then it fails and names EX-9.
- **AC-9** (EX-9): Given A spec has 80 lines and 3 rows in Files, when the check runs, then it passes.
- **AC-10** (EX-10): Given A spec has 4 rows in Files, when the check runs, then it fails with "4 files, over 3".
- **AC-11** (EX-11): Given A spec's Done when holds two commands, when the check runs, then it fails with "Done when needs exactly one command".
- **AC-12** (EX-12): Given An approved spec's Done when is a command that exits 0, when done runs, then it exits 0.
- **AC-13** (EX-13): Given A spec is a draft, when done runs, then it fails with "not approved" and the command does not run.
- **AC-14** (EX-14): Given A TP says "Status: Superseded by TP-04-new.md (2026-11-20)" and no TP-04-new.md exists, when status runs, then it fails and names TP-04-new.md.
- **AC-15** (EX-15): Given An approved spec rests on a superseded TP, when status runs, then it fails and names the superseded TP.
- **AC-16** (EX-16): Given An FRD is superseded and its examples have no tests, when the coverage scan runs, then it passes.
- **AC-17** (EX-17): Given The project has a changesets configuration and a commit stages scripts/check.ts only, when pre-commit runs, then it fails and says to add a changeset.
- **AC-18** (EX-18): Given The same commit also stages a new changeset file, when pre-commit runs, then it passes.
- **AC-19** (EX-19): Given A commit stages only documents and tests, when pre-commit runs, then it passes without a changeset.
- **AC-20** (EX-20): Given The project has no changesets configuration, when pre-commit runs on a code change, then the rule does not apply.
- **AC-21** (EX-21): Given On Windows, approved FRD-02 in slice chain has an example no test tags, when the coverage scan runs, then the failure names chain/frd/FRD-02-small-specs-states.md with forward slashes and no backslash.
- **AC-22** (EX-22): Given On Windows, an approved spec's Done when is "bun test test/*.test.ts", when done runs, then the glob expands as it does on Linux and the command exits 0.
- **AC-23** (EX-23): Given On Windows, an approved spec rests on a superseded TP, when status runs, then the failure names both documents with forward slashes.
- **AC-24** (EX-24): Given A spec says "Rests on: ..\tp\TP-01-x.md" and that file exists, when the check runs on Windows and on Linux, then the parent resolves on both.
- **AC-25** (EX-25): Given A script tests the operating system, or turns backslashes into slashes outside the one path helper, when the tests run, then they fail and name the script and line.
- **AC-26** (DT-1): Given a superseded document whose replacement exists: no, and an approved document rests on it: any, when status runs, then fail: the replacement does not exist.
- **AC-27** (DT-2): Given a superseded document whose replacement exists: yes, and an approved document rests on it: yes, when status runs, then fail: the approved document must rest on the replacement.
- **AC-28** (DT-3): Given a superseded document whose replacement exists: yes, and an approved document rests on it: no, when status runs, then pass; drift and coverage skip it.
- **AC-29** (ST-1): Given the transition "Approved to Superseded", then it is allowed, naming the replacement.
- **AC-30** (ST-2): Given the transition "Superseded to Approved", then it is refused: write a new document.
- **AC-31** (EX-26): Given An approved spec quotes EX-1 and EX-2 of its FRD and no test tags either, when status runs, then it shows the spec as pending.
- **AC-32** (EX-27): Given The same spec, and a test tags EX-1 only, when status runs, then it shows the spec as started.
- **AC-33** (EX-28): Given The same spec, and tests committed on the default branch tag EX-1 and EX-2, when status runs, then it shows the spec as built.
- **AC-34** (EX-29): Given An approved spec says "Built: yes" in its text and no test tags its rows, when status runs, then it shows the spec as pending and ignores the line.
- **AC-35** (EX-30): Given A built spec's Done when is a command that exits 0, when status runs with verify, then it passes.
- **AC-36** (EX-31): Given A built spec's Done when is "bun test test/x.test.ts" and the command exits 1, when status runs with verify, then it fails naming the spec and "bun test test/x.test.ts".
- **AC-37** (EX-32): Given A built spec's Done when would exit 1, when status runs without verify, then it passes and the command is never run.
- **AC-38** (EX-33): Given The project is pinned to format 5 and a built spec's Done when exits 1, when status runs with verify, then it passes and prints the failure as a warning.
- **AC-39** (EX-34): Given A built spec quotes the EX-4 row of its FRD, and the row has since changed, when the check runs, then the quote check reports nothing for that spec.
- **AC-40** (EX-35): Given An approved spec that is not built quotes the EX-4 row, and the row has since changed, when the check runs, then it fails with "quoted row not found" and names the row.
- **AC-41** (EX-36): Given The same spec, and the tags of EX-1 and EX-2 are only in a test file that is not committed, when status runs, then it shows the spec as started, not built.
- **AC-42** (EX-37): Given The same spec, and the tags of EX-1 and EX-2 are committed only on a branch other than the default branch, when status runs, then it shows the spec as started, not built.
- **AC-43** (EX-38): Given The same spec, and its FRD lists EX-1 and EX-2 in its Coverage waivers with reasons, and no test tags either, when status runs, then it shows the spec as pending, not built: a waiver does not count.
- **AC-44** (EX-39): Given An approved spec says "Fix of: REQ-7", quotes EX-1, and the one test that tags EX-1 carries a covers tag only, when the trace scan runs, then it fails naming the spec and "no property test".
- **AC-45** (EX-40): Given The same spec, and a test also tags EX-1 with a property tag, when the trace scan runs, then it passes.
- **AC-46** (EX-41): Given The same as EX-39, and the spec has no "Fix of:" line, when the trace scan runs, then it passes: a spec not marked as a fix is not held to the rule.
- **AC-47** (EX-42): Given The same as EX-39, and the spec quotes EX-2 as well and no test tags EX-2, when the trace scan runs, then the fix rule reports nothing, because the spec is not built, and the pending rules decide.
- **AC-48** (EX-43): Given The same as EX-39, and the project is pinned to a format before 6, when the trace scan runs, then it passes and prints the failure as a warning.
- **AC-49** (EX-44): Given The text of the invariant skill, when the text test reads it, then it holds the pass that lists assumed invariants, writes them as INVARIANTS rows, and the word "counterexample".
- **AC-50** (EX-45): Given The text of the spec skill and of the review skill, when the text test reads them, then each refuses a test whose expected value is computed the way the code computes it, and says to take it from a literal or the FRD example.
- **AC-51** (EX-46): Given The text of the fix skill, when the text test reads it, then it holds, in this order: a command that reproduces the symptom, three to five causes ranked with a prediction each, one variable at a time, and the regression test watched failing.
- **AC-52** (EX-47): Given The text of the review skill, when the text test reads it, then it says a test whose expected value is a literal or the FRD example is accepted, as the source of the expected value.
- **AC-53** (EX-48): Given A copy of the fix skill text with the regression test watched failing taken out, when the text test reads it, then it fails and names the missing step.
