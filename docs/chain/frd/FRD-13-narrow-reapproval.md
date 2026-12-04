# FRD-13: A spec is suspect only when a row it rests on changed

Status: Approved (2026-12-04)
Approval: content MV7efrmwPKwE; rests on ../PRD.md ml-3mwDvadhP

## Summary

A spec's Approval line lists the hash of each row it quotes and of each row those rows name, instead of the hash of its whole parent. Drift fails the spec only when one of those rows changed or is gone, and a report prints the old and the new text of each so an agent can say whether the spec still fits. The owner then clears the spec or has it fixed. Older records keep working until the spec is approved again.

Last change: 2026-12-04, the row record is written at every format and the rewrite of old records is a command (D-55); before that, first draft for the owner, answering REQ-44 (D-49), on the graph of REQ-46 (D-52)

One feature of the [slice PRD](../PRD.md). No technology names. Every row has an id; tests, specs and review findings cite the ids.

## Why
[REQ-44](../../requests/REQ-44-narrow-reapproval.md), accepted with D-49: adding rows to an FRD made a spec suspect that quoted two other rows. It builds on [FRD-01](FRD-01-drift-trace-history.md), which holds the drift check, and on the graph of D-52, which already hashes each row. FRD-on-PRD, TP and UX children keep the whole-document hash until measured (D-49).

## Requirements covered
R-CHAIN-9.

## Behavior

| ID | Pattern | Requirement |
|---|---|---|
| FR-CHAIN-13-1 | WHEN | WHEN the owner approves a spec, or clears one, the system shall write on its Approval line, for the document it rests on, the hash of each row the spec quotes and of each row of that document those rows name, followed through the rows they name in turn, in place of the hash of the whole document. |
| FR-CHAIN-13-2 | IF | IF an approved spec has a row record and a row it lists has other text, or is no longer in the document it rests on, THEN drift shall fail the spec as suspect and name the row, and shall fail nothing for a change to any other row of that document. |
| FR-CHAIN-13-3 | WHEN | WHEN the changes of a suspect spec are asked for, the system shall print for each changed or missing row its id, its old text and its new text, taking the old text from the spec's own quote of the row or, for a row it does not quote, from the commit of the document whose row has the recorded hash, and shall print "old text not found" when no commit has it. |
| FR-CHAIN-13-4 | WHEN | WHEN the owner clears a spec that has a row record, the system shall refuse when its body changed since approval, and otherwise rewrite only the row hashes from the document as it is now. |
| FR-CHAIN-13-5 | WHERE | WHERE a spec's Approval line holds the hash of its whole parent, the system shall check it as it did before, whatever format the project is pinned to, and write the row record when the owner next approves or clears the spec. |
| FR-CHAIN-13-6 | WHEN | WHEN the owner asks for the rewrite of the records, the system shall rewrite the Approval line of each approved spec that is not suspect into the row record, whatever format the project is pinned to, change no other line, and list each suspect spec, left as it is. |
| FR-CHAIN-13-7 | always | The status skill shall tell an agent that finds a spec suspect by a row to read the changes of that spec, to answer "still fits" with the reason or "does not fit" naming what in the spec no longer matches, and to leave the clear or the fix to the owner. |

## Rules and examples

| Rule | Text | Covers |
|---|---|---|
| RULE-1 | A spec's record covers the rows it quotes and the rows those rows name, and nothing else of its parent; a document that is not a spec keeps the hash of its whole parent. | FR-CHAIN-13-1, FR-CHAIN-13-2 |
| RULE-2 | A changed or missing recorded row makes a spec suspect; the hash only raises the question, and the owner answers it after an agent reports whether the spec still fits. | FR-CHAIN-13-2, FR-CHAIN-13-3, FR-CHAIN-13-4, FR-CHAIN-13-7 |
| RULE-3 | A record of the old form keeps its meaning until the spec is approved or cleared again, so no project fails because the new form exists. | FR-CHAIN-13-5, FR-CHAIN-13-6 |

| Example | Rule | Kind | Given | When | Then |
|---|---|---|---|---|---|
| EX-1 | RULE-1 | positive | An approved spec quotes EX-1, which names RULE-1, its record lists EX-1 and RULE-1 of its FRD, and a new row EX-9 is added to that FRD | status runs | the spec passes |
| EX-2 | RULE-1 | boundary | The same, and EX-2, a row the spec does not quote and EX-1 does not name, is reworded | status runs | the spec passes |
| EX-3 | RULE-1 | positive | A spec quotes EX-1, EX-1 names RULE-1, RULE-1 covers FR-1, all in its FRD | the owner approves the spec | its Approval line lists the hash of EX-1, RULE-1 and FR-1 of that FRD, and no hash of the whole FRD |
| EX-4 | RULE-1 | boundary | An approved FRD rests on its PRD, and one row of the PRD is reworded | status runs | the FRD is suspect, because only a spec has a row record |
| EX-5 | RULE-2 | negative | The spec of EX-1, and the text of EX-1 changes in its FRD | status runs | it fails: suspect, and names EX-1 |
| EX-6 | RULE-2 | negative | The same, and EX-1 is as recorded while RULE-1, which it names, changes | status runs | it fails: suspect, and names RULE-1 |
| EX-7 | RULE-2 | negative | The same, and EX-1 is removed from its FRD | status runs | it fails: suspect, and names EX-1 as missing |
| EX-8 | RULE-2 | boundary | The same, and EX-1 changes only in runs of spaces, blank lines or line endings | status runs | the spec passes |
| EX-9 | RULE-2 | positive | A spec suspect by EX-1, its body unchanged | the owner clears it | only the row hashes on its Approval line change, and status then passes it |
| EX-10 | RULE-2 | negative | A spec suspect by EX-1, and its own body edited since approval | the owner clears it | clear is refused with "body changed since approval: approve it again" and the file is unchanged |
| EX-11 | RULE-2 | positive | A spec suspect by EX-1, which it quotes verbatim | the changes of the spec are asked for | it prints EX-1, the old text from the spec's quote and the new text from the FRD, and exits 0 |
| EX-12 | RULE-2 | boundary | A spec suspect by RULE-1, which it does not quote, and an earlier commit of the FRD holds RULE-1 with the recorded hash | the changes of the spec are asked for | it prints RULE-1, the old text from that commit and the new text, and exits 0 |
| EX-13 | RULE-2 | negative | The same, and no commit of the FRD holds RULE-1 with the recorded hash | the changes of the spec are asked for | it prints RULE-1 with "old text not found" and the new text, and exits 0 |
| EX-14 | RULE-2 | positive | The text of the status skill | the text test reads it | it tells the agent to read the changes of a spec suspect by a row, to answer "still fits" with the reason or "does not fit" naming what no longer matches, and leaves the clear or the fix to the owner |
| EX-15 | RULE-3 | positive | An approved spec whose Approval line holds the hash of its whole FRD, and the FRD is unchanged | status runs | the spec passes |
| EX-16 | RULE-3 | negative | The same, and any row of the FRD is reworded | status runs | it fails: suspect, and names the FRD, as when the record was written |
| EX-17 | RULE-3 | boundary | A project pinned to format 5 | the owner approves a spec | its Approval line lists the rows, as at any format |
| EX-18 | RULE-3 | positive | A spec suspect with a record of the old form | the owner clears it | its Approval line now lists the rows, and no other line changes |
| EX-19 | RULE-3 | positive | A project pinned to format 5, and an approved spec that is not suspect, with a record of the old form | the rewrite of the records runs | the Approval line lists the rows, the body fingerprint is the same and no other line changes |
| EX-20 | RULE-3 | boundary | The same, and a second approved spec that is suspect | the rewrite of the records runs | the file of the suspect spec is unchanged, and the output lists it |

## Decision table
n/a: each rule is one condition; the examples cover them. The result of a drift check is the decision table of FRD-01, where "parents match record" means, for a spec with a row record, that every listed row matches.

## States
n/a: a spec is a draft or approved as in FRD-01; this adds only the form of the record, whole parent or rows.

## Invariants
n/a: the repository keeps no invariants register yet; RULE-1 to RULE-3 are covered by the examples.

## Quality criteria

| ID | Characteristic (ISO/IEC 25010) | Criterion |
|---|---|---|
| QC-1 | Functional suitability | All 20 examples pass in the test run: 20 of 20, and the scan reports 0 uncovered examples of this FRD. |
| QC-2 | Performance efficiency | n/a: the row hashes are read from the graph built once per run (D-52); FRD-01 QC-2 bounds the full run. |
| QC-3 | Compatibility | The row ids and hashes in the record use forward slashes and the same hash form as the whole-document record, so a Windows and a Linux checkout agree. |
| QC-4 | Interaction capability | Every suspect failure names the spec, the row and the owner's next step, asserted in EX-5, EX-6 and EX-7. |
| QC-5 | Reliability | A refused clear leaves the file byte-identical, asserted in EX-10. |
| QC-6 | Security | n/a: the record detects change and does not prove who approved; FRD-01 QC-6 holds. |
| QC-7 | Maintainability | The scan reports 0 dead tags and 0 uncovered examples for this FRD at approval. |
| QC-8 | Flexibility | n/a: nothing here is configured; the record is written the same at every format (D-55). |
| QC-9 | Safety | n/a: a wrong result delays an approval and endangers nobody. |

## Cross-cutting
n/a: the repository keeps no cross-cutting register yet.

## Information
Reads: the Approval line, the quoted rows and the Rows table of each spec; the rows of the document it rests on, with their hashes; the commits of that document, for old text. Writes: the Approval line of a spec, on approve, clear and migrate.

## Open questions
None.

## Acceptance criteria
Generated from the examples, decision table and states; never edited by hand.

- **AC-1** (EX-1): Given An approved spec quotes EX-1, which names RULE-1, its record lists EX-1 and RULE-1 of its FRD, and a new row EX-9 is added to that FRD, when status runs, then the spec passes.
- **AC-2** (EX-2): Given The same, and EX-2, a row the spec does not quote and EX-1 does not name, is reworded, when status runs, then the spec passes.
- **AC-3** (EX-3): Given A spec quotes EX-1, EX-1 names RULE-1, RULE-1 covers FR-1, all in its FRD, when the owner approves the spec, then its Approval line lists the hash of EX-1, RULE-1 and FR-1 of that FRD, and no hash of the whole FRD.
- **AC-4** (EX-4): Given An approved FRD rests on its PRD, and one row of the PRD is reworded, when status runs, then the FRD is suspect, because only a spec has a row record.
- **AC-5** (EX-5): Given The spec of EX-1, and the text of EX-1 changes in its FRD, when status runs, then it fails: suspect, and names EX-1.
- **AC-6** (EX-6): Given The same, and EX-1 is as recorded while RULE-1, which it names, changes, when status runs, then it fails: suspect, and names RULE-1.
- **AC-7** (EX-7): Given The same, and EX-1 is removed from its FRD, when status runs, then it fails: suspect, and names EX-1 as missing.
- **AC-8** (EX-8): Given The same, and EX-1 changes only in runs of spaces, blank lines or line endings, when status runs, then the spec passes.
- **AC-9** (EX-9): Given A spec suspect by EX-1, its body unchanged, when the owner clears it, then only the row hashes on its Approval line change, and status then passes it.
- **AC-10** (EX-10): Given A spec suspect by EX-1, and its own body edited since approval, when the owner clears it, then clear is refused with "body changed since approval: approve it again" and the file is unchanged.
- **AC-11** (EX-11): Given A spec suspect by EX-1, which it quotes verbatim, when the changes of the spec are asked for, then it prints EX-1, the old text from the spec's quote and the new text from the FRD, and exits 0.
- **AC-12** (EX-12): Given A spec suspect by RULE-1, which it does not quote, and an earlier commit of the FRD holds RULE-1 with the recorded hash, when the changes of the spec are asked for, then it prints RULE-1, the old text from that commit and the new text, and exits 0.
- **AC-13** (EX-13): Given The same, and no commit of the FRD holds RULE-1 with the recorded hash, when the changes of the spec are asked for, then it prints RULE-1 with "old text not found" and the new text, and exits 0.
- **AC-14** (EX-14): Given The text of the status skill, when the text test reads it, then it tells the agent to read the changes of a spec suspect by a row, to answer "still fits" with the reason or "does not fit" naming what no longer matches, and leaves the clear or the fix to the owner.
- **AC-15** (EX-15): Given An approved spec whose Approval line holds the hash of its whole FRD, and the FRD is unchanged, when status runs, then the spec passes.
- **AC-16** (EX-16): Given The same, and any row of the FRD is reworded, when status runs, then it fails: suspect, and names the FRD, as when the record was written.
- **AC-17** (EX-17): Given A project pinned to format 5, when the owner approves a spec, then its Approval line lists the rows, as at any format.
- **AC-18** (EX-18): Given A spec suspect with a record of the old form, when the owner clears it, then its Approval line now lists the rows, and no other line changes.
- **AC-19** (EX-19): Given A project pinned to format 5, and an approved spec that is not suspect, with a record of the old form, when the rewrite of the records runs, then the Approval line lists the rows, the body fingerprint is the same and no other line changes.
- **AC-20** (EX-20): Given The same, and a second approved spec that is suspect, when the rewrite of the records runs, then the file of the suspect spec is unchanged, and the output lists it.
