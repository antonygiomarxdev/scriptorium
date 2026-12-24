# FRD-18: A document is reviewed by a fresh reader before the owner is asked

Status: Approved (2026-12-24)
Approval: content 1UCSDws4KPWA; rests on ../PRD.md jpxC7kHvFpu_

## Summary

One command, `review-doc`, gives a document to a fresh reader who compares it with its parents and the code, and writes the record of that review. `approve` then refuses a version that no review found free of gaps, a document that rests on or quotes one not approved, and a spec whose done command passes before the work. So the owner is asked only about documents that were tried first. A document that a project adopts from an older process is reviewed too.

Last change: 2026-12-23, gaps of the last reading closed: writing `reviewModel` past the edit gate, submodules in the copy, an answer that holds a list, and the Git Bash form of the home folder (REQ-65, D-73 to D-76)

One feature of the [slice PRD](../PRD.md). Every row has an id; tests, specs and review findings cite the ids.

## Why
[REQ-65](../../requests/REQ-65-documents-tried-before-approval.md), SD-2 to SD-5: documents reach the owner with gaps, and the checks read only their form. In its trial, a reader on Sonnet 5.6 at medium effort found 27 of 30 planted errors at about $0.50 a review, and Opus 5.6 at medium 25 at about $0.90, so Sonnet is the value to start with for `reviewModel`.

The command is not called `review`, because the skill of that name reviews code. The record stops a step that was forgotten, not an agent that forges one.

## Requirements covered
R-CHAIN-42.

## Behavior
- **Last approved version**: the newest version of the document, in the project folder or its committed history, renames followed, whose Approval line matches its own content.
- **Built**: said of a spec that has a last approved version and in which every EX, DT, ST and INV id that its Rows quote from an FRD, the one on its `Quoted from:` line or else its parent, is tagged in any test file of the project, whatever its folder and the project's format (D-64). The default branch that R-CHAIN-28 asks for is left out on purpose, so that a spec can be approved again while it is being built. So a spec never approved is not built, and one that quotes no such id is built from its first approval.
- **Content**: what the fingerprint of the Approval line covers. It leaves out the Status, Approval, Links, Blocked by and Last change lines.

| ID | Pattern | Requirement |
|---|---|---|
| FR-CHAIN-18-1 | WHEN | WHEN `check.ts review-doc <document>` runs on a document that `approve` takes, the system shall start one reader: a fresh session that gets nothing of the conversation that wrote the document, on the model that the project configuration key `reviewModel` names, at medium effort, in a throwaway copy of the project's files as they are at that moment, uncommitted ones and the tracked files of checked-out submodules included. Left out are the review records, the untracked files of a submodule and what git ignores, which is never a tracked file. The copy is removed when the command ends. |
| FR-CHAIN-18-2 | always | The reader shall go over the document point by point against the documents it rests on and the code, and answer either "it can be built as it is" or a list of the gaps that would make the built result wrong, each with its place in the document and what does not fit. An answer that lists such a gap is a list of gaps, whatever else it says. |
| FR-CHAIN-18-3 | WHERE | WHERE the document has a last approved version, the reader shall be given that version and shall judge only what differs from it. |
| FR-CHAIN-18-4 | WHEN | WHEN the reader has answered, `review-doc` shall print the answer, write it to the document's review record in place of the one before, and exit 0 for no gap and 1 for a gap. |
| FR-CHAIN-18-5 | IF | IF the reader ends without one of the two answers or with a result that its own list contradicts, the key `reviewModel` is not set, `approve` does not take the document, or the content is the same as in its last approved version, THEN `review-doc` shall exit 1, say which, and leave the record as it was. |
| FR-CHAIN-18-6 | always | The review record shall show `<home>` in place of every appearance of the path of the user's home folder, whatever comes before or after it, whatever the slashes, doubled ones too, and the case of the letters, and in each of its forms: the one the system gives, the real one when it is reached through a link, and, for a path with a drive letter, the one Git Bash gives, such as `/c/Users/ana`. The longest form is replaced first. Masking too much is accepted. |
| FR-CHAIN-18-7 | IF | IF a review is the third or later in a row of one document to list a gap THEN `review-doc` shall also print "<n> reviews in a row list a gap: tell the owner that the document is probably too large or a decision is missing". |
| FR-CHAIN-18-8 | always | Each skill that runs `approve`, and the migrate and status skills, which send documents to the owner, shall tell the agent three steps: run `review-doc` before the owner is asked; close each gap in the document from the parents, the code or a source, or else with the owner's answer, asked one question at a time (REQ-65 SD-3), each with a recommendation (R-CHAIN-36); and run `review-doc` again until it lists no gap or prints the line of FR-CHAIN-18-7. Each shall also say the step for when `reviewModel` is not set: ask the owner which model, recommending `claude-sonnet-5-6`, and write it as `reviewModel` in the project configuration, keeping the other keys; where the edit gate refuses that file, through an accepted request with `Short path: .scriptorium/config.json`, never around the gate. The init and adopt skills shall do this right after `install`. The spec, adopt and status skills shall also tell the agent to add the line of FR-CHAIN-18-11 to each spec it is for. |
| FR-CHAIN-18-9 | IF | IF no review record matches the document's content, or the matching one lists a gap, THEN `approve` shall refuse, unless the content is the same as in its last approved version. The owner's yes does not lift the refusal: the gap is closed in the document, which is then reviewed again (D-74). A document that the owner approved in an older process, and that the adopt skill moves into the chain, has no exception (D-76). |
| FR-CHAIN-18-10 | IF | IF any document that this one rests on, as `status` reads them (for a TP on an FRD, the cross-cutting TP too), or the one on a spec's `Quoted from:` line, is not approved or accepted, or was edited since its approval, THEN `approve` shall refuse, name the first that fails, in that order, and say what to do about it. A spec with no `Rests on:` line, as at format 1, rests on the FRD of its number in its slice, the one the format 1 spec check reads, and then on the TP of that number there, each that exists; where neither exists it rests on none. A registry counts as approved, and so does a document approved without an Approval line. |
| FR-CHAIN-18-11 | WHEN | WHEN `review-doc` or `approve` runs on a spec that is not built and has no "Stays green: <reason>" line above its first `## ` heading, the system shall run the spec's done command as `done` does, in the project folder and not in the copy, and shall fail if the command exits 0. `review-doc` runs it before the reader starts, gives its output, even when empty, to the reader and keeps it in the record. The line is for a refactor, an operations spec, a spec whose work existed before its first recorded approval, or a spec whose work is done and that quotes a row no test tags, such as a waived one. |
| FR-CHAIN-18-12 | IF | IF a spec whose done command must run does not hold exactly one THEN both commands shall fail with the message that `done` gives. In a project at format 1, where a spec has a command per task, no command is run. |
| FR-CHAIN-18-13 | always | In every project, whatever its format (D-75), `approve` shall check in the order FR-CHAIN-18-9, FR-CHAIN-18-10, FR-CHAIN-18-12, FR-CHAIN-18-11, print the first refusal, exit 1 and leave the document unchanged, and so shall the other commands that approve, `drift.ts approve` and `scriptorium approve`. |

## Rules and examples
Unless an example says otherwise, `reviewModel` is set, the parents are approved and not edited since, and the reader is a stand-in that gives the answer the example names. `<command>` is the spec's done command.

| Rule | Text | Covers |
|---|---|---|
| RULE-1 | A fresh reader reviews the version it was given, and only the command writes the record. | FR-CHAIN-18-1, FR-CHAIN-18-2, FR-CHAIN-18-4, FR-CHAIN-18-5, FR-CHAIN-18-6 |
| RULE-2 | A document approved before is reviewed for its change only. | FR-CHAIN-18-3, FR-CHAIN-18-5 |
| RULE-3 | Gaps are closed, not only reported, and the owner hears of a document that still has them after three reviews. | FR-CHAIN-18-7, FR-CHAIN-18-8 |
| RULE-4 | Nothing is approved in a version that no review found free of gaps. | FR-CHAIN-18-9, FR-CHAIN-18-13 |
| RULE-5 | Nothing is approved that rests on or quotes a document the owner has not approved as it is now. | FR-CHAIN-18-10 |
| RULE-6 | A spec's done command fails before the work, or the spec says why it stays green. | FR-CHAIN-18-11, FR-CHAIN-18-12 |

| Example | Rule | Kind | Given | When | Then |
|---|---|---|---|---|---|
| EX-1 | RULE-1 | positive | A draft FRD, and a reader that answers "it can be built as it is" | `review-doc` runs on it on 2026-12-23 | it prints that answer and exits 0, and the record holds the answer, the FRD's fingerprint, the model, 2026-12-23 and a count of 0 |
| EX-2 | RULE-1 | positive | A draft FRD with no record, and a reader that lists 2 gaps | `review-doc` runs | it prints both gaps and exits 1, and the record holds both gaps and a count of 1 |
| EX-3 | RULE-1 | boundary | A draft FRD whose row EX-1 is edited while the reader works, and a reader that finds no gap | `review-doc` ends, then `approve` runs | the record holds the fingerprint from before the edit, and `approve` refuses with "no review of this version: run review-doc" |
| EX-4 | RULE-1 | negative | A document with a record, and a reader that stops with an error, then one that answers "looks good" | `review-doc` runs each time | each time it exits 1 with "the reader gave no result: run review-doc again" and the record is unchanged |
| EX-5 | RULE-1 | negative | The project configuration has no key `reviewModel` | `review-doc` runs on a draft FRD | it exits 1 with "reviewModel is not set in the project configuration", and no reader starts |
| EX-6 | RULE-1 | negative | A request, REQ-6 | `review-doc` runs on it | it exits 1 with "review-doc is for the documents approve takes", and no reader starts |
| EX-7 | RULE-1 | boundary | A new source file not yet committed, an ignored file `.env`, and a record of an earlier review | `review-doc` runs, and the reader deletes a file of its copy | the copy held the source file and neither `.env` nor the record, it is gone when the command ends, and the record is the only file of the project that changed |
| EX-8 | RULE-1 | boundary | The home folder is `C:\Users\ana`, and the reader's gaps name `C:\Users\ana\app\a.md`, `C:/Users/ana/app/b.md`, `C:\\Users\\ana\\app\\c.md`, `c:\users\ana\app\d.md`, `C:\Users\anabel\e.md` and `/c/Users/ana/h.md`; then it is `/root`, and they name `src/root/index.ts`; then it is `/home/ana`, a link to `/data/home/ana`, and they name `/home/ana/f.md` and `/data/home/ana/g.md` | `review-doc` runs each time | the record names them as `<home>\app\a.md`, `<home>/app/b.md`, `<home>\\app\\c.md`, `<home>\app\d.md`, `<home>bel\e.md`, `<home>/h.md`, `src<home>/index.ts`, `<home>/f.md` and `<home>/g.md` |
| EX-9 | RULE-2 | positive | An FRD whose approval is committed, then set to Draft with only its row EX-3 changed | `review-doc` runs | the reader is given the last approved version and told to judge only what differs from it |
| EX-10 | RULE-2 | boundary | An FRD that was approved and then edited, and the approved version was never committed | `review-doc` runs | the reader is told to judge the whole document |
| EX-11 | RULE-2 | negative | An approved FRD, not edited since | `review-doc` runs | it exits 1 with "nothing changed since the last approval", and no reader starts |
| EX-12 | RULE-3 | positive | Two reviews in a row of a document listed a gap | a third review lists one | it also prints "3 reviews in a row list a gap: tell the owner that the document is probably too large or a decision is missing" |
| EX-13 | RULE-3 | boundary | Three reviews of a document: two listed a gap, the third none | a fourth review lists a gap | the count is 1 and no "tell the owner" line is printed |
| EX-14 | RULE-3 | positive | The text of every skill that runs `approve`, and of the migrate and status skills | the text test reads it | in each one, `review-doc` comes before the owner is asked, with the three steps of FR-CHAIN-18-8 and its step for when `reviewModel` is not set, the accepted request included, the init and adopt skills do that step right after `install`, and the spec, adopt and status skills say to add "Stays green: <reason>" to each kind of spec that FR-CHAIN-18-11 names |
| EX-15 | RULE-3 | negative | A copy of the frd skill with `review-doc` taken out | the text test reads it | it fails and names the frd skill |
| EX-16 | RULE-4 | positive | A draft PRD whose review lists no gap, and then only its Last change line is edited | `approve` runs | it approves |
| EX-17 | RULE-4 | negative | A draft PRD in a project at format 1, whose review lists no gap, and then one requirement is edited | each command that approves runs | each refuses with "no review of this version: run review-doc", exits 1 and leaves the file unchanged |
| EX-18 | RULE-4 | negative | A draft PRD whose review matches it and lists 1 gap, and another whose review lists 2 | `approve` runs on each | it refuses the first with "the last review lists 1 gap: close it and run review-doc again" and the second with "the last review lists 2 gaps: close them and run review-doc again" |
| EX-19 | RULE-4 | boundary | An FRD approved before this feature, with its Approval line, no review record and no edit since, whose PRD was changed and approved again | `approve` runs on the FRD | it approves |
| EX-20 | RULE-5 | positive | A reviewed spec that rests on `docs/CHECKS.md` and whose done command fails, and a reviewed FRD whose PRD is approved but has no Approval line | `approve` runs on each | it approves both |
| EX-21 | RULE-5 | negative | A reviewed FRD whose PRD is a draft | `approve` runs on the FRD | it refuses with "docs/chain/PRD.md is Draft: approve it first" |
| EX-22 | RULE-5 | negative | A reviewed FRD whose PRD says Approved and was edited since | `approve` runs on the FRD | it refuses with "docs/chain/PRD.md changed since its approval: approve it again first" |
| EX-23 | RULE-6 | positive | A draft spec whose done command needs a package in an ignored folder of the project, and exits 1 because its test file does not exist yet | `review-doc` runs and finds no gap, then `approve` runs | the reader and the record get the command's output, which names the missing test file and not the package, and `approve` approves |
| EX-24 | RULE-6 | negative | A draft spec, never approved, that quotes no example and whose done command exits 0 | `review-doc` runs | it exits 1 with "the done command already passes: <command>", no reader starts and no record is written |
| EX-25 | RULE-6 | boundary | A draft spec reviewed with no gap while its done command failed, and then a test file is changed so that the command exits 0 | `approve` runs | it refuses with "the done command already passes: <command>" |
| EX-26 | RULE-6 | boundary | Three specs whose done command exits 0: a draft with "Stays green: the refactor changes no behavior" in its header, one approved without an Approval line with "Stays green: built before its first recorded approval", and a draft with "Stays green:" and no reason | `review-doc` runs on each | the first two are reviewed without running their command, and the third exits 1 with "the done command already passes: <command>" |
| EX-27 | RULE-6 | boundary | A spec in a project at format 5 that rests on a TP, whose approval is committed and whose EX and DT rows, quoted from an FRD, are all tagged in `src/book.test.ts`, set to Draft with one sentence changed and reviewed with no gap; its done command exits 0 | `approve` runs | it approves without running the command |
| EX-28 | RULE-6 | negative | A draft spec in a project at format 2, with two commands under Done when | `review-doc` runs | it exits 1 with "Done when must hold exactly one backticked command", and no reader starts |
| EX-29 | RULE-6 | boundary | A draft spec in a project at format 1, with a "Done when:" line in each task | `review-doc` runs and finds no gap, then `approve` runs | no done command is run, and `approve` approves |
| EX-30 | RULE-1 | boundary | A project at format 2 that uses Changesets, and a draft FRD that passes its checks, with a review record whose gap quotes a phrase that the docs lint refuses | the FRD and its record are committed with no changeset | the pre-commit check lets the commit through, and the docs lint reports nothing about the record |
| EX-31 | RULE-5 | negative | `docs/pickups/frd/FRD-01-book-a-slot.md` is a draft, and three reviewed specs: one at format 5 that rests on an approved TP and quotes that FRD, and two of a project at format 1, with no `Rests on:` line: `docs/pickups/specs/SPEC-01-book-a-slot.md`, and `docs/pickups/specs/SPEC-02-cancel-a-booking.md`, whose FRD is approved and whose TP, `docs/pickups/tp/TP-02-cancel-a-booking.md`, is a draft | `approve` runs on each | it refuses the first two with "docs/pickups/frd/FRD-01-book-a-slot.md is Draft: approve it first" and the third with "docs/pickups/tp/TP-02-cancel-a-booking.md is Draft: approve it first" |

## Decision table
n/a: `approve` stops at the first refusal, in the order of FR-CHAIN-18-13, so no conditions combine.

## States
n/a: a document stays Draft or Approved; the record adds no status.

## Invariants
n/a: the repository keeps no invariants register yet; EX-17 holds the one that matters.

## Quality criteria

| ID | Characteristic (ISO/IEC 25010) | Criterion |
|---|---|---|
| QC-1 | Functional suitability | All 31 examples pass in the test run, and the scan reports 0 uncovered examples of this FRD. Before the release, 1 review of a real document with the real reader is run by hand and its record shown to the owner. |
| QC-2 | Performance efficiency | One `review-doc` starts at most 1 reader, counted by the stand-in reader in the tests. |
| QC-3 | Compatibility | The examples pass on Linux and Windows in continuous integration. |
| QC-4 | Interaction capability | Each refusal of `approve` says what is wrong and what to do or which command is at fault, asserted in EX-17, EX-18, EX-21, EX-22, EX-25 and EX-31. |
| QC-5 | Reliability | A reader that fails changes no record (EX-4). |
| QC-6 | Security | The reader changes no file of the project and is given no ignored file (EX-7), and a record holds no path of the home folder in the forms of FR-CHAIN-18-6 (EX-8). |
| QC-7 | Maintainability | The scan reports 0 dead tags for this FRD at approval. |
| QC-8 | Flexibility | n/a: one reader and one record are all the request asks for. |
| QC-9 | Safety | n/a: endangers nobody. |

## Cross-cutting
n/a: the repository keeps no cross-cutting register yet.

## Information
Reads: the document, its last approved version, the documents it rests on or quotes, the project's files, the tags of its tests, and the keys `reviewModel` and `format`.

Keeps one review record per document, outside the document and committed with the project so that every clone has it. It is not a chain document: the document checks do not read it, and committing it with its document needs no changeset and no spec. It holds the answer with its gaps, the fingerprint of the version read, the model, the date, the output of the done command when it ran, and the count of reviews in a row that listed a gap, 0 after one that lists none.

What stays as it is: `clear`, `rewrite-records` and `backfill-blocked-by` approve nothing, so none of these refusals applies to them, and a document can be reviewed while its parent is a draft. An example of another FRD that expects an approval, or a refusal because of a parent, now needs a review record too. A document approved without an Approval line has no last approved version, so recording that line takes a review of the whole document.

## Open questions
None.

## Acceptance criteria
Generated from the examples, decision table and states; never edited by hand.

- **AC-1** (EX-1): Given A draft FRD, and a reader that answers "it can be built as it is", when `review-doc` runs on it on 2026-12-23, then it prints that answer and exits 0, and the record holds the answer, the FRD's fingerprint, the model, 2026-12-23 and a count of 0.
- **AC-2** (EX-2): Given A draft FRD with no record, and a reader that lists 2 gaps, when `review-doc` runs, then it prints both gaps and exits 1, and the record holds both gaps and a count of 1.
- **AC-3** (EX-3): Given A draft FRD whose row EX-1 is edited while the reader works, and a reader that finds no gap, when `review-doc` ends, then `approve` runs, then the record holds the fingerprint from before the edit, and `approve` refuses with "no review of this version: run review-doc".
- **AC-4** (EX-4): Given A document with a record, and a reader that stops with an error, then one that answers "looks good", when `review-doc` runs each time, then each time it exits 1 with "the reader gave no result: run review-doc again" and the record is unchanged.
- **AC-5** (EX-5): Given The project configuration has no key `reviewModel`, when `review-doc` runs on a draft FRD, then it exits 1 with "reviewModel is not set in the project configuration", and no reader starts.
- **AC-6** (EX-6): Given A request, REQ-6, when `review-doc` runs on it, then it exits 1 with "review-doc is for the documents approve takes", and no reader starts.
- **AC-7** (EX-7): Given A new source file not yet committed, an ignored file `.env`, and a record of an earlier review, when `review-doc` runs, and the reader deletes a file of its copy, then the copy held the source file and neither `.env` nor the record, it is gone when the command ends, and the record is the only file of the project that changed.
- **AC-8** (EX-8): Given The home folder is `C:\Users\ana`, and the reader's gaps name `C:\Users\ana\app\a.md`, `C:/Users/ana/app/b.md`, `C:\\Users\\ana\\app\\c.md`, `c:\users\ana\app\d.md`, `C:\Users\anabel\e.md` and `/c/Users/ana/h.md`; then it is `/root`, and they name `src/root/index.ts`; then it is `/home/ana`, a link to `/data/home/ana`, and they name `/home/ana/f.md` and `/data/home/ana/g.md`, when `review-doc` runs each time, then the record names them as `<home>\app\a.md`, `<home>/app/b.md`, `<home>\\app\\c.md`, `<home>\app\d.md`, `<home>bel\e.md`, `<home>/h.md`, `src<home>/index.ts`, `<home>/f.md` and `<home>/g.md`.
- **AC-9** (EX-9): Given An FRD whose approval is committed, then set to Draft with only its row EX-3 changed, when `review-doc` runs, then the reader is given the last approved version and told to judge only what differs from it.
- **AC-10** (EX-10): Given An FRD that was approved and then edited, and the approved version was never committed, when `review-doc` runs, then the reader is told to judge the whole document.
- **AC-11** (EX-11): Given An approved FRD, not edited since, when `review-doc` runs, then it exits 1 with "nothing changed since the last approval", and no reader starts.
- **AC-12** (EX-12): Given Two reviews in a row of a document listed a gap, when a third review lists one, then it also prints "3 reviews in a row list a gap: tell the owner that the document is probably too large or a decision is missing".
- **AC-13** (EX-13): Given Three reviews of a document: two listed a gap, the third none, when a fourth review lists a gap, then the count is 1 and no "tell the owner" line is printed.
- **AC-14** (EX-14): Given The text of every skill that runs `approve`, and of the migrate and status skills, when the text test reads it, then in each one, `review-doc` comes before the owner is asked, with the three steps of FR-CHAIN-18-8 and its step for when `reviewModel` is not set, the accepted request included, the init and adopt skills do that step right after `install`, and the spec, adopt and status skills say to add "Stays green: <reason>" to each kind of spec that FR-CHAIN-18-11 names.
- **AC-15** (EX-15): Given A copy of the frd skill with `review-doc` taken out, when the text test reads it, then it fails and names the frd skill.
- **AC-16** (EX-16): Given A draft PRD whose review lists no gap, and then only its Last change line is edited, when `approve` runs, then it approves.
- **AC-17** (EX-17): Given A draft PRD in a project at format 1, whose review lists no gap, and then one requirement is edited, when each command that approves runs, then each refuses with "no review of this version: run review-doc", exits 1 and leaves the file unchanged.
- **AC-18** (EX-18): Given A draft PRD whose review matches it and lists 1 gap, and another whose review lists 2, when `approve` runs on each, then it refuses the first with "the last review lists 1 gap: close it and run review-doc again" and the second with "the last review lists 2 gaps: close them and run review-doc again".
- **AC-19** (EX-19): Given An FRD approved before this feature, with its Approval line, no review record and no edit since, whose PRD was changed and approved again, when `approve` runs on the FRD, then it approves.
- **AC-20** (EX-20): Given A reviewed spec that rests on `docs/CHECKS.md` and whose done command fails, and a reviewed FRD whose PRD is approved but has no Approval line, when `approve` runs on each, then it approves both.
- **AC-21** (EX-21): Given A reviewed FRD whose PRD is a draft, when `approve` runs on the FRD, then it refuses with "docs/chain/PRD.md is Draft: approve it first".
- **AC-22** (EX-22): Given A reviewed FRD whose PRD says Approved and was edited since, when `approve` runs on the FRD, then it refuses with "docs/chain/PRD.md changed since its approval: approve it again first".
- **AC-23** (EX-23): Given A draft spec whose done command needs a package in an ignored folder of the project, and exits 1 because its test file does not exist yet, when `review-doc` runs and finds no gap, then `approve` runs, then the reader and the record get the command's output, which names the missing test file and not the package, and `approve` approves.
- **AC-24** (EX-24): Given A draft spec, never approved, that quotes no example and whose done command exits 0, when `review-doc` runs, then it exits 1 with "the done command already passes: <command>", no reader starts and no record is written.
- **AC-25** (EX-25): Given A draft spec reviewed with no gap while its done command failed, and then a test file is changed so that the command exits 0, when `approve` runs, then it refuses with "the done command already passes: <command>".
- **AC-26** (EX-26): Given Three specs whose done command exits 0: a draft with "Stays green: the refactor changes no behavior" in its header, one approved without an Approval line with "Stays green: built before its first recorded approval", and a draft with "Stays green:" and no reason, when `review-doc` runs on each, then the first two are reviewed without running their command, and the third exits 1 with "the done command already passes: <command>".
- **AC-27** (EX-27): Given A spec in a project at format 5 that rests on a TP, whose approval is committed and whose EX and DT rows, quoted from an FRD, are all tagged in `src/book.test.ts`, set to Draft with one sentence changed and reviewed with no gap; its done command exits 0, when `approve` runs, then it approves without running the command.
- **AC-28** (EX-28): Given A draft spec in a project at format 2, with two commands under Done when, when `review-doc` runs, then it exits 1 with "Done when must hold exactly one backticked command", and no reader starts.
- **AC-29** (EX-29): Given A draft spec in a project at format 1, with a "Done when:" line in each task, when `review-doc` runs and finds no gap, then `approve` runs, then no done command is run, and `approve` approves.
- **AC-30** (EX-30): Given A project at format 2 that uses Changesets, and a draft FRD that passes its checks, with a review record whose gap quotes a phrase that the docs lint refuses, when the FRD and its record are committed with no changeset, then the pre-commit check lets the commit through, and the docs lint reports nothing about the record.
- **AC-31** (EX-31): Given `docs/pickups/frd/FRD-01-book-a-slot.md` is a draft, and three reviewed specs: one at format 5 that rests on an approved TP and quotes that FRD, and two of a project at format 1, with no `Rests on:` line: `docs/pickups/specs/SPEC-01-book-a-slot.md`, and `docs/pickups/specs/SPEC-02-cancel-a-booking.md`, whose FRD is approved and whose TP, `docs/pickups/tp/TP-02-cancel-a-booking.md`, is a draft, when `approve` runs on each, then it refuses the first two with "docs/pickups/frd/FRD-01-book-a-slot.md is Draft: approve it first" and the third with "docs/pickups/tp/TP-02-cancel-a-booking.md is Draft: approve it first".
