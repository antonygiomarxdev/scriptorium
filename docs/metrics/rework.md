# Rework queue

Status: Draft

## Summary

Open findings only, each with one cause from the list below (D-32). A finding leaves when its cause gets a proven prevention; git keeps the history. A cause found twice with no prevention blocks the project, and a finding of a prevented cause blocks too, because the prevention did not hold. FRD-01 of the metrics slice specifies the checks; until they are built, the lead applies them by hand.

Last change: 2026-12-26, R-141 added (C-1); before that 2026-12-25, R-140 added (C-10); before that 2026-12-24, R-139 added (C-6); before that 2026-12-24, R-138 added (C-8); before that 2026-12-24, R-136 (C-1) and R-137 (C-8) added; before that 2026-12-24, R-135 added (C-1); before that 2026-12-24, R-134 added (C-6); before that 2026-12-24, R-133 added (C-9); before that 2026-12-23, R-132 added (C-6); before that 2026-12-23, R-131 added (C-8); before that 2026-12-23, R-130 added (C-1); before that 2026-12-23, R-129 added with the new cause C-16, and the count of C-1 brought up to date with R-127 and R-128; before that 2026-12-21, R-124 added (C-10); before that 2026-12-21, R-123 added (C-8); before that 2026-12-19, R-122 added (C-8); before that 2026-12-18, R-117 to R-120 added (C-6, C-10, C-8); before that 2026-12-16, Open counts refreshed from the findings table, and the Causes intro allows a gate, hook or ratchet prevention and judgment reasons (REQ-54, D-62)

- Blocking today: none. C-1, C-2, C-3, C-4, C-5, C-6, C-8, C-9, C-10, C-12, C-13 and C-14 are open by judgment; their findings stay in the log.
- Build and review are the step for no finding: review found no change built against its spec.

## Causes

A new cause needs the owner. Prevention: a checks row of the project's checks (command, gate, hook or ratchet, with a replay of the failure it catches, and the date it shipped), or `judgment: <reason>` when no tool can catch it.

| ID | Step | Cause | Open | Prevention | Since |
|---|---|---|---|---|---|
| C-1 | FRD | An example is missing, usually a negative one: another id, folder or slice, an error, a value going the wrong way. | 55 | judgment: a missing example is seen only by a mutant or a review; the rule check for FRD examples predates most findings | 2026-12-10 |
| C-2 | Spec | A clause of a Files row's Holds column, or of the summary, has no row behind it. | 11 | judgment: whether a Holds clause has a row behind it is a reading of its meaning | 2026-12-10 |
| C-3 | Spec | The Files table misses a file the change needs. | 9 | judgment: which file a change needs is known only once it is built | 2026-12-10 |
| C-4 | Spec | The spec asks for behavior no row and no user needs. | 3 | judgment: whether a user needs a behavior is the owner's call | 2026-12-10 |
| C-5 | FRD | A row describes something a test cannot assert. | 3 | judgment: whether a test can assert a row depends on what the row means | 2026-12-10 |
| C-6 | Lead | The lead wrote text or code with no review against its source. | 9 | judgment: the lead's own text has no source a tool can read | 2026-12-10 |
| C-7 | Lead | One instruction says two opposite things. | 1 | none | n/a |
| C-8 | Team practice | A rule lives only in prose or in a message, so nothing enforces it. | 12 | judgment: a rule only in prose has nothing a tool reads until it becomes a check | 2026-12-10 |
| C-9 | Check | Two checks apply the same rule differently. | 9 | judgment: each pair of checks that disagree is found one at a time; the kind parity test predates most findings | 2026-12-10 |
| C-10 | Check | A document error no check catches. | 14 | judgment: by its definition no check catches it; each finding becomes its own check | 2026-12-10 |
| C-11 | CI | A workflow step runs in a case it should not. | 1 | none | n/a |
| C-12 | Test | A test fixture reads as a real tag or document to the repository's own checks. | 4 | judgment: whether a fixture reads as real depends on each check's own reading | 2026-12-10 |
| C-13 | Build | New code repeats code that already exists in the project (REQ-7). | 6 | judgment: repeated code is found by reading; a tool would flag look-alikes | 2026-12-10 |
| C-14 | Ask | The owner was asked a question that research or the lead could answer (REQ-10). | 2 | judgment: whether research could answer a question is a judgment | 2026-12-10 |
| C-15 | Build | A name or command resolves to something outside the project: another person's package, a global tool, a path above the project. | 1 | none | n/a |
| C-16 | Build | The code departs from the spec and its own test repeats the departure, so every check passes. | 1 | none | n/a |

## Open findings

| ID | Date | Change | Cause | Finding |
|---|---|---|---|---|
| R-1 | 2026-11-20 | SPEC-03-1 | C-3 | The builder changed scripts/hook-stop.ts, which the spec's Files table did not list; the change was needed. |
| R-2 | 2026-11-20 | SPEC-03-2 | C-1 | Format 1 spec rules running under format 2 broke no test. |
| R-3 | 2026-11-20 | SPEC-03-3 | C-1 | The dead tag failure lost its format tag and no test failed. |
| R-4 | 2026-11-20 | SPEC-03-4 | C-1 | The migrate dry run listed spec and status failures only, not lint or coverage. |
| R-5 | 2026-11-20 | SPEC-03-4 | C-1 | The CRLF branch of the rewrite had no test. |
| R-6 | 2026-11-20 | SPEC-03-5 | C-15 | The hook ran `bunx scriptorium`; that name on npm is another person's package, and a test run downloaded and ran it on the owner's machine. moved from C-1: the hook called a name that resolves outside the project (owner, 2026-11-27). |
| R-7 | 2026-11-20 | SPEC-03-5 | C-1 | Removing the hook's cd to the root broke no test. |
| R-8 | 2026-11-20 | SPEC-03-5 | C-1 | Reading the pin from the current folder instead of the document's project broke no test. |
| R-9 | 2026-11-20 | SPEC-03-6 | C-5 | The EX-18 test checks a proxy, not what the row says. |
| R-10 | 2026-11-20 | SPEC-04-1 | C-1 | Removing the drift check broke no test: a spec changed after approval still unlocked its files. |
| R-11 | 2026-11-20 | SPEC-04-2 | C-1 | A covers tag matched by id alone: FRD-02/EX-4 counted for FRD-01/EX-4. |
| R-12 | 2026-11-20 | SPEC-04-3 | C-1 | A hook error that allowed the edit broke no test. |
| R-13 | 2026-11-20 | SPEC-04-3 | C-1 | NotebookEdit and the hook entry in hooks.json had no test. |
| R-14 | 2026-11-20 | SPEC-04-3 | C-1 | Pre-commit skipped .scriptorium/, so lowering the pin through a shell would switch the gate off. |
| R-15 | 2026-11-20 | SPEC-04-4 | C-2 | A covers tag from another slice counted. |
| R-16 | 2026-11-20 | SPEC-03-9 | C-2 | Removing coverage from the migrate dry run broke no test. |
| R-17 | 2026-11-20 | SPEC-03-11 | C-4 | Mapping only .md paths to their project broke no test, even with a test for a folder argument. |
| R-18 | 2026-11-20 | SPEC-03-12 | C-6 | The readme and skills said `bunx scriptorium`, and said the gate was not built. |
| R-19 | 2026-11-20 | SPEC-04-3 | C-7 | The builder changed gate.ts outside the spec's Files table. |
| R-20 | 2026-11-20 | FRD-03, FRD-04 | C-8 | Builders kept working through a written pause and took blocked tasks. |
| R-21 | 2026-11-20 | FRD-02, FRD-03 | C-8 | The lead fixed code and wrote configuration with no spec; builders built specs still in Draft. |
| R-22 | 2026-11-20 | PRD | C-9 | status read "None. Q-1 to Q-5 were answered" as an open question; approve did not. |
| R-23 | 2026-11-20 | PRODUCT | C-10 | Text after the closing fence broke the product diagram. |
| R-24 | 2026-11-20 | Release | C-11 | The version workflow published v0.4.0 from the version branch before its merge. |
| R-25 | 2026-11-20 | SPEC-04-4 | C-1 | The edit hook counts a covers tag with no slice for any slice's FRD of that number; only the later coverage scan reports it as ambiguous. |
| R-26 | 2026-11-20 | SPEC-04-4 | C-12 | A test fixture held the text of a covers tag for another slice; the repository's coverage scan read it as a dead tag and blocked the commit. |
| R-27 | 2026-11-20 | Metrics FRD-01 | C-9 | approve accepted the FRD, then the coverage scan blocked every commit because its examples had no tests yet; the FRD went back to Draft until its tests exist. |
| R-28 | 2026-11-20 | SPEC-04-1 | C-13 | The builder copied the isTest rule from scripts/pre-commit.ts into scripts/gate.ts; both copies remain. |
| R-29 | 2026-11-20 | Chain FRD-05 | C-9 | A draft FRD that needs a new PRD requirement cannot sit in the repository: the PRD edit breaks its approval and the FRD alone fails the stop hook, so there is no place for a proposed amendment while the owner decides. |
| R-30 | 2026-11-20 | Another project, FRD approval | C-14 | Before an approval the owner was asked a domain fact with published sources; it was researched only after the owner said so. |
| R-31 | 2026-11-20 | Ops SPEC-01-3 | C-1 | No example for a mutation run that fails to start: an "or true" after each run made a broken night look clean (now MUT-6). |
| R-32 | 2026-11-20 | Ops SPEC-01-3 | C-1 | Three mutants of scripts/mutation.ts survived: the script filter, a mapped test file that does not exist, and the merge of several reports. |
| R-33 | 2026-11-20 | Ops SPEC-01-4 | C-3 | The Files table missed scripts/mutation.ts, which needed a map entry for scripts/affected.ts. |
| R-34 | 2026-11-20 | Ops SPEC-01-4 | C-1 | A changed test fixture ran alone instead of the whole suite; no example covered a fixture. |
| R-35 | 2026-11-20 | Ops SPEC-01-4 | C-13 | ci.yml repeats in a grep the rule of scripts/affected.ts for what a document is. |
| R-36 | 2026-11-20 | Ops SPEC-01-4 | C-1 | No example for the plan script failing: CI then ran only bun test --changed and the failure went unseen (now AFF-6). |
| R-37 | 2026-11-20 | SPEC-05-1 | C-1 | Two mutants survived: the format 3 tag dropped from Reuses failures other than a missing section, and specFails tagging twice; no example at pin 2 has a missing file. |
| R-38 | 2026-11-20 | SPEC-05-1 | C-1 | QC-6 says the check reads files inside the project only, but no example covers a path outside it, and "../../x" is read as given. |
| R-39 | 2026-11-20 | Metrics SPEC-01-3 | C-12 | The EX-6 test staged a file the FRD-04 gate blocks, so it failed for the wrong reason. |
| R-40 | 2026-11-20 | Metrics SPEC-01-3 | C-3 | The Files table missed scripts/mutation.ts again: every new script needs an entry in its map. |
| R-41 | 2026-11-20 | SPEC-05-2 | C-5 | Nothing tests the template and skill text: deleting the Reuses section or the C-13 sentence passes the whole suite. |
| R-42 | 2026-11-21 | SPEC-06-2 | C-6 | The lead changed five templates and missed PRODUCT.md; the text test found it. |
| R-43 | 2026-11-21 | SPEC-05-2, SPEC-06-2 | C-2 | The review-skill clause of each Files table had no quoted row, and Done when did not run the text tests. |
| R-44 | 2026-11-21 | Ops SPEC-01-3 | C-1 | The MUT-6 test matched strings anywhere in the workflow: three of four mutants survived; and a failed job loses its incremental cache (MUT-4). |
| R-45 | 2026-11-21 | Ops SPEC-01-4 | C-1 | The "or plan=all" fallback never fired behind a pipe, and the AFF-6 test accepted that dead line: removing the working -z guards survived. |
| R-46 | 2026-11-21 | Metrics SPEC-01-1 | C-2 | Build says an unreadable table fails with the file name (QC-5), but no row or test covers it; three mutants survived. |
| R-47 | 2026-11-21 | Metrics SPEC-01-1 | C-13 | scripts/rework.ts writes its own table-cell and CHECKS.md readers beside the ones in scripts/lint-docs.ts, against its Reuses section. |
| R-48 | 2026-11-21 | Metrics SPEC-01-2 | C-4 | The build added behavior no row asks for: "n/a" and "-" as no prevention, several causes per finding, and a "no command" failure; the mutants that remove them survived. |
| R-49 | 2026-11-21 | SPEC-06-1 | C-1 | Four mutants survived: the UX and TP calls of the answerer rule, the file name in folder checks, and a placeholder accepted as the owner reason; no example covers them. |
| R-50 | 2026-11-21 | Metrics SPEC-01-3 | C-4 | The EX-6 test stages a document, so it cannot show that the pre-commit rework gate blocks a commit with no document; and the report added a no-queue message and a "?" step no row asks for; four mutants survived. |
| R-51 | 2026-11-21 | Metrics SPEC-01-1 | C-10 | The Reuses section named docStatus and gate, which the build does not use; the check only proves the names exist, not that the code uses them. |
| R-52 | 2026-11-21 | SPEC-06-1 | C-1 | Two mutants survived: the answerer is not anchored right after the Q-n id, and the check may read the whole document instead of the Open questions section; no example covers either. |
| R-53 | 2026-11-21 | Metrics SPEC-01-3 | C-1 | Four mutants survived: pre-commit ignoring the pin or dropping its format 2 warning, the report crashing on an unknown cause, and the root argument of rework ignored; no example covers pre-commit under format 2. |
| R-54 | 2026-11-21 | FRD-05, FRD-06 | C-10 | The coverage waivers were written as prose, not "uncovered: EX-n reason", so the scan ignored them and blocked the commit; approval did not catch the wrong form. |
| R-55 | 2026-11-21 | SPEC-07-1 | C-1 | Ids were read from the whole request, not only its Decision section, and no test failed: no example has an id outside the Decision. |
| R-56 | 2026-11-21 | SPEC-07-1 | C-1 | An ADR-0029 file matcher without the trailing dash would also match ADR-00290-x.md, and no test failed. |
| R-57 | 2026-11-21 | SPEC-07-1 | C-1 | A Rests on path to a missing file falls back to the FR-id rule silently; no example says what should happen. |
| R-58 | 2026-11-21 | SPEC-07-1 | C-1 | With no Rests on line, a TP that cites no FR id is no longer reported, and no test failed: EX-6 tests only a wrong FR id. |
| R-59 | 2026-11-21 | SPEC-07-2 | C-2 | The approve refusal of a request that is not accepted is needed by EX-8, but the Files text names only chainStatus. |
| R-60 | 2026-11-21 | metrics SPEC-01-2 | C-12 | The rework report test checks only that C-9 is absent, so an extra "?: 1" line for an unknown cause passes. |
| R-61 | 2026-11-21 | SPEC-07-3 | C-1 | Status with a TP resting on a registry was not tested: removing the registry half of the parent test in chainStatus fails nothing, since EX-15 uses a request. |
| R-62 | 2026-11-21 | SPEC-07-3 | C-13 | "Is this parent a request or a registry" is written twice in scripts/check.ts, in parentIds and in chainStatus. |
| R-63 | 2026-11-21 | SPEC-08-3 | C-2 | scripts/history.ts compares fingerprints too, but the Files row named only drift.ts; the builder found it. |
| R-64 | 2026-11-21 | FRD-08 | C-5 | The cap waiver was designed from one report (lint) without replaying the TP check, which also holds legacy ADRs to the template; the waiver was replaced by a cutoff. |
| R-65 | 2026-11-21 | SPEC-08-2 | C-12 | The bad-cutoff failure was tagged format 3 against the spec, and the EX-11 test used only pin 3, so the tag passed every test. |
| R-66 | 2026-11-21 | SPEC-08-2 | C-13 | The ADR number pattern is written three times and the cited-file match twice, against "one pattern, written once per file". |
| R-67 | 2026-11-21 | SPEC-01-5 of ops | C-6 | The larder rework queue was never written: the gate refused the write inside a longer script, the error was not read, and status passes with no queue, so the commit shipped without it. |
| R-68 | 2026-11-21 | SPEC-09-1 | C-1 | approve run with a path from another folder records no parent fingerprint and passes, so status then fails the document as suspect; found while building the adopted fixture. |
| R-69 | 2026-11-21 | SPEC-02-1 | C-1 | No example for a queue file deleted at a commit, for author and committer dates that differ, or for weeks whose events arrive out of order; each mutant survives. |
| R-70 | 2026-11-21 | chain FRD-09 | C-1 | clear from another folder, a path with docs twice, and a path with no docs folder are untested for the project-root fix. |
| R-71 | 2026-11-21 | chain FRD-09 | C-13 | "The project root above docs/" is written three times: projectOf, splitDocPath and reusesFails. |
| R-72 | 2026-11-21 | SPEC-08-5 | C-1 | No example for a body line that holds "Links:" in the middle, for a link URL with spaces, or for an empty link text; each mutant survives. |
| R-73 | 2026-11-21 | chain FRD-08 | C-1 | The Links line is left out of the fingerprint and any link text passes the lint, so a sentence written as link text can be added after approval with no drift. |
| R-74 | 2026-11-21 | SPEC-08-5 | C-1 | The rows say a header line, but the fingerprint and the cap leave out every line starting with "Links:" anywhere; 400 body Links lines pass the cap, and no example puts a Links line in the body. |
| R-75 | 2026-11-21 | SPEC-08-7 | C-1 | No example for a document with no "## " heading, or for a "##x" line, around the Links rule; each mutant survives. |
| R-76 | 2026-11-21 | chain FRD-08 | C-1 | FR-CHAIN-08-3 exempted legacy ADRs in the docs lint and the TP check but not in status, so renaming them to ADR-NNNN made status fail all 26 of another project. |
| R-77 | 2026-11-21 | SPEC-08-8 | C-1 | "legacy" was added to the status list for every ADR, so an ADR above the cutoff passes status by writing "legacy" by hand; no example had a hand-written legacy status. |
| R-78 | 2026-11-22 | SPEC-08-9 | C-1 | No example changes only the case of a word in a quoted row, or pins that a bullet row is compared as written; both mutants survive. |
| R-79 | 2026-11-22 | a909ad5 | C-6 | CI on main was red for eight pushes: a test wrote to the parent of the temp folder, which is / on Linux, and the lead pushed without reading the CI result of any push. moved from C-1: the lead pushed without reading CI, a process failure, not a missing example (owner, 2026-11-27). |
| R-80 | 2026-11-22 | chain FRD-01 | C-1 | The fingerprint leaves out every line starting with "Approval: " or "Status: ", not only the header ones, so body text on such a line is not covered by the approval; no example puts one in the body. |
| R-81 | 2026-11-22 | SPEC-08-11 | C-8 | A builder edited scripts/ in the checkout that adopting projects run in their hooks; a half-done drift.ts edit failed 157 and 184 approved documents there until the lead restored it. Builds now run in a separate worktree. moved from C-1: a builder edited the live checkout, a team-practice failure, not a missing example (owner, 2026-11-27). |
| R-82 | 2026-11-22 | SPEC-08-11 | C-1 | No example uses a bold "**Status:**" line or "Approval:" with no space in the fingerprint rule; both mutants survive, and the cap and the fingerprint define the Approval line slightly differently. |
| R-83 | 2026-11-22 | SPEC-11-3 | C-1 | The spec says the page holds renderable syntax and cited ids, but no row or test pins those rules; removing any of them passes. |
| R-84 | 2026-11-22 | SPEC-11-2 | C-1 | The build allowed fifteen Mermaid types where FR-CHAIN-11-2 allows six, and passed because EX-4 tested only one type outside the list. |
| R-85 | 2026-11-22 | SPEC-10-2 | C-1 | No example has a default, optional, rest or generic parameter, so the argument count check fails correct specs that use them. |
| R-86 | 2026-11-22 | SPEC-08-8 | C-1 | Status marks every legacy ADR approved before it reads its status line, so a spec resting on a superseded legacy ADR passes; no example had one. |
| R-87 | 2026-11-22 | SPEC-01-6 | C-1 | Eleven of twelve workflow mutants survive: the tests read for words, and RL-2 accepts any "exit 0". A failed tag after the version commit leaves that version untagged forever. |
| R-88 | 2026-11-22 | SPEC-11-1 | C-1 | The build let a Mermaid block replace the ST rows in States, which no row says; a test pinned the loosening. |
| R-91 | 2026-11-23 | SPEC-08-12 | C-3 | The Files tables missed scripts/mutation.ts for the new scripts/kinds.ts, the third time after R-33 and R-40; the lead split the gate into SPEC-08-15 to fit it. Prevention to propose: the spec check fails a spec that creates a scripts/*.ts file and has no scripts/mutation.ts row. |
| R-90 | 2026-11-22 | SPEC-08-1 | C-9 | The summary command took an ADR as ADR-NNN-name.md only, while the hook sent it every ADR-* file, so an accepted ADR-NNNN-name.md was asked for a Last change line. Seven sites read an ADR name with four digit rules; FRD, UX, TP, SPEC and REQ names disagreed too. Found by another project's builder. Fix: one kind rule (SPEC-08-12 to SPEC-08-14), and EX-36 compares every reader on every name form. |
| R-89 | 2026-11-22 | SPEC-11-2 | C-14 | The lead committed an approved FRD whose other specs were not built yet; the trace check in CI failed on its uncovered rows. The lead ran the lint tests, not the CI gate set (trace). |
| R-92 | 2026-11-26 | Review of the mutation workflow fix | C-1 | Mutants M1 (delete the mv line) and M2 (put back --jsonReporter.fileName) survived: no test guarded the change that broke CI. |
| R-93 | 2026-11-26 | Review of the test-files-skip-the-cap change | C-1 | Mutant M5 survived: the bullet-row path of rowPath in scripts/check.ts had no test. |
| R-94 | 2026-11-26 | REQ-29 | C-10 | IN-1 put Source on its own line, but findings are 5-cell table rows (scripts/rework.ts:27); review found it, no check could. |
| R-95 | 2026-11-26 | Writer task 13 | C-8 | After the gate hook refused a Write, the writer edited skills/*.md and an approved FRD through a Python script run by Bash, which the hook does not guard. The lead found it and reverted it. The rule "a hook refusal is a stop" lived in a message only. |
| R-96 | 2026-11-26 | hook-gate.ts | C-9 | hook-gate.ts takes the project root from the session cwd, while other checks take it from the document, so a file in a nested worktree (.claude/worktrees/) missed the docs/ exemption. Fix: task 17. |
| R-97 | 2026-11-26 | Message to an adopting project | C-6 | The lead said "Scriptorium has no diagram rule" without checking; diagramFails in scripts/check.ts exists. Corrected within minutes. A claim made with no evidence. |
| R-98 | 2026-11-26 | Reuses check | C-1 | check.ts said "no Reuses section" when the section existed but held no valid entry; no example had a section with a bad entry (fixed in 846575b). |
| R-99 | 2026-11-26 | chain FRD check | C-10 | `check.ts frd docs/chain CHAIN` prints 17 "PRD requirement R-CHAIN-n is covered by no FRD" failures on this repository's own chain, and nothing in the commit gate makes them visible. |
| R-100 | 2026-11-26 | Issues 7, 8, 13 and 14 | C-8 | This repository is pinned at format 2, where the gate only warns, so the code changes for those four issues went in with no approved spec. The rule that code needs an approved spec was not enforced here. |
| R-101 | 2026-11-26 | scripts/drift.ts approve | C-8 | An agent can approve its own spec: approval is a Status line and a hash with no secret (scripts/drift.ts:92-101), and docs/ is exempt from the gate. "Agents never approve" (D-6) lives in prose only. |
| R-102 | 2026-11-26 | L-21 | C-2 | The format 5 rule (an approved TP citing an ADR with no ADR file) has no FRD row or spec behind it. |
| R-103 | 2026-11-26 | scripts/pre-commit.ts | C-9 | pre-commit judges the whole working tree, not the staged content, so one unapproved FRD edit in the tree blocked every commit. |
| R-104 | 2026-11-26 | SPEC-11-3 | C-10 | A built spec had to be re-approved because it quotes an FRD row verbatim and the row changed. A built spec cannot say it is history. No cause fits exactly. |
| R-105 | 2026-11-26 | SPEC-11-4, SPEC-11-5 | C-3 | The Done when command `bun test test/install.test.ts` times out on EX-23 at bun's 5 s default; package.json runs the suite with --timeout 120000, and the spec did not say so. |
| R-106 | 2026-11-26 | Issue 15 prototype | C-10 | The FRD placement warning gave 8 of 8 false positives on this repository's own FRDs. It was held and the code removed; the evidence is on issue 15. No cause fits exactly. |
| R-107 | 2026-11-29 | Merge of main into claude/practical-ptolemy-yb5icg | C-9 | The pre-commit gate judged every staged file of a merge commit as the branch's change: .claude-plugin/plugin.json and CHANGELOG.md, byte for byte main's release commits, were refused as files no spec names and as a change with no changeset. CI's checks compare against the base branch and pass; the gate has no notion of a merge. |
| R-108 | 2026-12-12 | SPEC-03-13 | C-2 | The Holds column says EX-27 and EX-28 prove `finish` reading the project's pin; reverting `finish` to `readFormat(".")` leaves both green. The `tp` path is caught only by FRD-09 EX-1 in test/adopted.test.ts, which the Holds does not cite. |
| R-109 | 2026-12-12 | SPEC-03-13 | C-2 | The Holds column says EX-27 and EX-28 prove the unknown-pin check reading the project's pin; reverting it to `pinProblem(".")` leaves the Done when green (167 pass). No test runs `check.ts spec` directly on a project pinned at 9 from another folder: FRD-03 EX-24 covers the command-line tool, which starts the script from the document's project. |
| R-110 | 2026-12-12 | SPEC-03-13 | C-2 | Removing `"migrate"` from the `project` list leaves all 167 tests green, so the clause that migrate keeps reading the root it is given has no test of its own. |
| R-111 | 2026-12-12 | SPEC-03-13 | C-2 | Of the spec command's two `readFormat(project)` calls, only the gate call is covered: reverting the `specFails` call to "." leaves 24 tests green and flips a format-1 spec checked from a format-5 folder from FAIL to PASS. |
| R-112 | 2026-12-12 | SPEC-03-13 | C-3 | The Done when `bun test test/check.test.ts test/adopted.test.ts` omits `--timeout 120000`; on a loaded machine 3 or 4 child-process tests time out at bun's 5 s default. Same shape as R-105. |
| R-113 | 2026-12-13 | SPEC-01-11 | C-3 | test/text.test.ts still asserted that the CI push trigger lists only main, and the spec's Files table did not list it, so the whole suite went red (EX-7). Found by the review of PR #40; fixed in SPEC-01-13. |
| R-114 | 2026-12-13 | SPEC-01-11 | C-3 | README.md still described the "Version Packages" release path, and the spec's Files table did not list it, so the repository's own instructions contradicted GL-3. Found by the review of PR #40; fixed in SPEC-01-13. |
| R-115 | 2026-12-14 | SPEC-01-12, CLAUDE.md | C-10 | The documented release step (changeset version and sync-version committed on release/x.y.z) was refused by pre-commit: plugin.json and CHANGELOG.md have no approved spec and the bump commit adds no new changeset. Found when cutting release/0.16.1; no cause fits exactly, C-10 is closest. Request REQ-52. |
| R-116 | 2026-12-14 | SPEC-01-14 | C-3 | The second empty changeset added so the round-2 build commit passes the changeset rule (release-bump-gate-narrow.md) was not in the spec's Files table. Found by the round-2 review of SPEC-01-14; added to the Files table in the same spec. |
| R-117 | 2026-12-18 | REQ-56 | C-6 | The lead told the owner nothing capped a spec's size, without reading scripts/lint-docs.ts, where CAPS already caps a spec at 80 lines (D-5); the owner's decision rested on it until the lead corrected the request. |
| R-118 | 2026-12-18 | SPEC-01-16 | C-10 | Adding the id SC-1 to a Decision bullet of REQ-56 failed the CI summary job (body changed, Summary did not); nothing runs summary-diff before the push, so it showed only on the pull request, and the fix needed a PR line and a new commit. |
| R-119 | 2026-12-18 | REQ-57 | C-8 | The lead wrote the feedback duty (record an R-n row when a step fails) and then did not do it: a CI failure and a writer run that wrote nothing went unrecorded until the owner asked. The rule lives only in the skill text; nothing reminds the lead at the moment a step fails. |
| R-120 | 2026-12-18 | SPEC-15-7 | C-10 | The writer's two files failed `biome format` (one line wrapped, one extra pair of parentheses); the Done when command `bun test test/drift.test.ts` does not run it, so the lead found it only by running format:check by hand. |
| R-121 | 2026-12-19 | SPEC-01-13 | C-9 | `clear` on 12 specs rewrote only their Approval line; the fingerprint ignores that line but `summary-diff` counted it as a changed body, so the `summary` CI job failed. Worked around with a PR line; the rule should be one. |
| R-122 | 2026-12-19 | FRD-08 | C-8 | The lead ran `check.ts approve` on FRD-08 before the owner said yes to that document, reading a general go-ahead as approval; the rule that only the owner approves lives in prose and nothing stops the command. Caught the same turn and asked for confirmation before any commit. |
| R-123 | 2026-12-21 | FRD-01 to FRD-17 | C-8 | Scriptorium's own chain has no cross-cutting TP and no TP per FRD (D-13, R-CHAIN-5), yet 16 FRDs were approved and their specs rest on the FRD directly; the spec check allows an FRD as parent, so nothing stops the skipped step. Found when the TP for FRD-17 had no cross-cutting TP to rest on. |
| R-124 | 2026-12-21 | SPEC-17-2 | C-10 | A spec that changes a file an earlier spec of the same series creates fails `check.ts spec` with "not a tracked file", so a series of specs cannot be written ahead and approved together; the specs of FRD-17 are written one after the previous is built. No cause fits exactly: a new cause or a check that reads Blocked by is the owner's call. |
| R-125 | 2026-12-21 | TP-17 | C-10 | The cross-cutting TP had no decision on how the code is laid out, so TP-17 put its code in the flat `scripts/` folder; the owner saw it before any spec was approved. A TP decision that no check asks for was missing (TD-8 added). |
| R-126 | 2026-12-22 | SPEC-17-1 | C-10 | The done command passed before any work: `bun test` with several files ignores a missing one. Two reviews missed it and running the command found it. |
| R-127 | 2026-12-23 | REQ-55 | C-1 | `builtSpecs` looks for the tags of the quoted rows on the spec's parent, so a spec that rests on a TP and quotes an FRD is never counted as built: on the example project with every id tagged it returned none, and 3 when the same specs rest on the FRD. The rows of REQ-55 had no example with a TP as parent. The third review of FRD-18 found it. |
| R-128 | 2026-12-23 | FRD-18 | C-1 | Approved after a review with no gap, and two later reviews found five that matter, such as a spec approved while the FRD it quotes is a draft. The lead had softened the reader's question ("do not look for something to say"): on a draft with 10 planted errors it found 5 or 6, and 9 with the first wording. TP-18 fixes the wording and says to measure it before changing it. |
| R-129 | 2026-12-23 | SPEC-18-5 | C-16 | The spec gives the sentence "it can be built as it is" in lower case; the scriba wrote it with a capital in the code and in the test, so all tests passed. Its worker reported it as a gap of the spec, which it was not. The lead saw it by reading the diff against the spec. |
| R-130 | 2026-12-23 | FRD-04 | C-1 | The gate before code never ran: in 6 of 6 headless sessions with the plugin loaded, a plain request for a feature was built by writing the files from the shell, with no call to an edit tool and no refusal. QC-6 accepts edits through a shell as a gap that pre-commit and CI cover, but no example has an agent that uses the shell from the start, which was the normal case here. |
| R-131 | 2026-12-23 | Build of FRD-18 | C-8 | Seven rounds of the scriba, about 11 minutes each, did nothing: the lead's prompts named a wrapper that leaves standard input open, and the scriba waited for it. The team's own skill already had the cause measured and the command that avoids it; nothing makes a prompt use that command. The same prompt with standard input closed wrote its edit in 18 seconds. |
| R-132 | 2026-12-23 | SPEC-18-8 | C-6 | The lead closed a minor point after the last reading and wrote two rules that disagree: the Rows heading "as `checkSpec` finds it", which ignores the case of letters, and a pattern that does not. The owner approved it knowing that nobody had read that touch; the reader of the code found it. |
| R-133 | 2026-12-24 | SPEC-08-16 | C-9 | The summary check of a pull request leaves out any first Status line; the fingerprint only one that says Draft or Approved. So Approved to Superseded, or Open to Accepted, passes the summary check with no waiver and counts as a change for the fingerprint, though FR-CHAIN-08-19 says "the same" line. The spec's Build section was wider than its row. Found by another session that built old specs again. |
| R-134 | 2026-12-24 | SPEC-18-13 | C-6 | The lead corrected one line of an approved spec and of its skill and ran only some of the tests of its done command. The new line was the first of the skill to name `legacyAdrsThrough`, and test/install.test.ts reads the first one, so the done command failed. `review-doc` found it before the owner's approval was recorded. |
| R-135 | 2026-12-24 | SPEC-18-17 | C-1 | The refusals of an approval were tried on made-up documents only. A run over the documents of five real projects showed 43 approved specs that quote DECISIONS.md, each of which would be refused with advice that makes no sense, because the list of registries had three of the five. Several whole readings of the spec had not seen it; the review of the correction then found GLOSSARY.md. Found after the build and before the release. |
| R-136 | 2026-12-24 | SPEC-04-3 | C-1 | The edit gate looks for the project from the folder the session is in, not from the file. After a `cd` into a subfolder, or from a session opened above the project, that folder has no docs/PRODUCT.md, so the hook takes the project for one that does not use Scriptorium and allows the edit: seen by hand (exit 0 from src/ and docs/, exit 2 from the root) and in a real session with 0.19.0. No example has a session outside the root of the project. |
| R-137 | 2026-12-24 | test/ | C-8 | The tests make their folders in the system temporary folder and most are never deleted: 832 in one run of the suite, and more than 250,000 on the computer of the lead. Bun reads the list of every folder above the one it starts in, so each start there takes about 550 ms and not 17, and the suite took from 7 to 21 minutes; with an empty temporary folder it took 3 min 29 s with the same 745 passes. No rule asks a test to clean up after itself. |
| R-138 | 2026-12-24 | scripts/gate.ts | C-8 | A built spec still lets an agent edit every file it names: the refusal of FR-CHAIN-04-7 and FR-CHAIN-04-8 was approved on 2026-11-26 and no spec was ever written for it. EX-19 to EX-25 have no test. The trace prints approved rows with no spec only as a note in its report, so nobody was told for four weeks; the reader of FRD-04 found it. |
| R-139 | 2026-12-24 | REQ-68 | C-6 | The lead added a sentence to the Decision of a request that the owner had already accepted, while writing the skill text, and told nobody. The summary check in CI stopped the pull request and the reviewer named the sentence; it was taken out, and the instruction stayed only in the skill. |
| R-140 | 2026-12-25 | scripts/check.ts, scripts/review-doc.ts | C-10 | A done command runs in Bun's shell, which does not read it as bash does, and no check says so. `! <command>` always fails there (`command not found: !`), so finished work cannot pass. A quoted `$( )` is split into words, and dropped when empty: `test -n "$(git ls-files <missing file>)"` exits 0, so work that does not exist passes. Seen with bun 1.4.4 on Windows. Another adopting project found the first in the reading of a spec. None of the 159 done commands of this repository has either form. |
| R-141 | 2026-12-26 | FRD-04 | C-1 | The edit hook refuses a file inside `.git/`, such as a note that a session keeps there, though git never tracks it; another adopting project met it. FRD-04 has no example for it. The same happens with a file that git ignores, which the shell check of FR-CHAIN-04-11 passes over. Letting all of `.git/` through would open a hole: `.git/config` holds the `core.hooksPath` that turns the commit check on, and `.git/hooks/` can hold the check itself. |
