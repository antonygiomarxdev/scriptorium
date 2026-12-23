# FRD-01: Drift, traceability and history

Status: Approved (2026-12-19)
Approval: content zhSeK8zDzhdl; rests on ../PRD.md qCn1Gb30FtLG

## Summary

An owner who approves a document gets a record of what it said and what it rested on. From then on a check fails the document when its body is edited or its parent changes, until the owner approves again or clears the parent change. Tests name the examples they cover, and a scan fails dead names and approved examples nobody tests. The history of a document is read from git on request, never kept in the document. No document carries a version number. An example nobody tests yet is pending until a spec that quotes it has started; once every spec resting on the FRD is built, an untagged example fails. A trace report lists which test file tags which ids and how many rows of each FRD have no tag. An approval counts only when the owner merged it, and a built spec is history that drift skips. The chain is held as one graph per run, which status, drift, trace and the gate read, and which answers the impact of a row, the orphans (a request counts as cited by a PRD, an FRD, a spec or a decision row, and superseded or non-accepted pieces are skipped), a cycle of parents, a warning on what rested on a changed row, and which specs are independent.

Last change: 2026-12-18, the Stop hook reports drift only for documents the session changed and the ones that rest on them (FR-CHAIN-01-30, RULE-17, EX-65 to EX-67, REQ-60, D-67); before that 2026-12-04, orphans count a request cited by a spec or named in the decision register, and skip superseded and non-accepted ones (FR-CHAIN-01-25, EX-61 to EX-64, D-54); before that 2026-12-04, draft for the owner: the chain is one graph per run, with impact, orphan, cycle and independent-spec queries and a warning on what rested on a changed row (FR-CHAIN-01-22 to FR-CHAIN-01-29, RULE-12 to RULE-16, EX-42 to EX-60, REQ-46, D-52); before that 2026-12-03, an untagged row fails once every spec resting on the FRD is built, and a trace report (FR-CHAIN-01-19 to FR-CHAIN-01-21, EX-35 to EX-41, RULE-11, REQ-41, D-42); before that 2026-11-26, draft for the owner: the merger check is format 6, approve stamps the local day (EX-33, EX-34, REQ-33), pending rows (D-37), the merger check (D-38) and built specs skipped by drift (D-39), under D-40; before that 2026-11-20, a missing Approval line is a warning, not a failure (FR-CHAIN-01-3, EX-5, DT-2)

One feature of the [slice PRD](../PRD.md). No technology names. Every row has an id; tests, specs and review findings cite the ids.

## Why
It answers D-28 and L-14 in [the decision inbox](../../DECISIONS.md), with the [research](../../research/2026-11-20-traceability-tools.md) behind them. The pending rows answer [REQ-22](../../requests/REQ-22-approve-then-build.md) (D-37), the merger check [REQ-31](../../requests/REQ-31-only-the-owner-approves.md) (D-38) and built specs [REQ-32](../../requests/REQ-32-a-built-spec-says-it-is-built.md) (D-39); D-40 holds the build picks. The graph answers [REQ-46](../../requests/REQ-46-chain-as-one-graph.md) (D-52). It sits here because drift and trace are its first readers and the specs that depend on this FRD are the fewest.

## Requirements covered
R-CHAIN-3, R-CHAIN-9, R-CHAIN-23, R-CHAIN-24, R-CHAIN-25.

## Behavior

| ID | Pattern | Requirement |
|---|---|---|
| FR-CHAIN-01-1 | always | The system shall compute a document's fingerprint from its normalized body: one line-ending style, no trailing spaces, and the Status, Approval and Last change lines left out. |
| FR-CHAIN-01-2 | WHEN | WHEN the owner approves a document, the system shall write an Approval line directly under its Status line, holding the document's fingerprint and the fingerprint of each document it rests on. |
| FR-CHAIN-01-3 | IF | IF an approved document has no Approval line THEN the check shall pass it with a warning that it was approved without an Approval line and must be approved again to record one. |
| FR-CHAIN-01-4 | IF | IF the fingerprint of an approved document's body differs from its record THEN the check shall fail it and say the body changed since approval. |
| FR-CHAIN-01-5 | IF | IF the fingerprint of a document it rests on differs from its record THEN the check shall fail it and say it is suspect because that parent changed. |
| FR-CHAIN-01-6 | WHEN | WHEN the owner clears a suspect document, the system shall rewrite the parent fingerprints in its record to the current ones and change nothing else. |
| FR-CHAIN-01-7 | IF | IF the owner clears a document that is a draft or whose own body changed THEN the system shall refuse and leave the file unchanged. |
| FR-CHAIN-01-8 | WHEN | WHEN status runs, the system shall list every drifted document with its cause (body edited or parent changed) and the parent concerned. |
| FR-CHAIN-01-9 | IF | IF a test carries a covers tag that names an example, state or invariant no FRD defines THEN the scan shall fail it as a dead tag. |
| FR-CHAIN-01-10 | IF | IF an example, state or invariant of an approved FRD has no covers tag and no waiver in that FRD THEN the scan shall report it as pending in a note that lists the row, and shall fail it as uncovered only when an approved spec that is not superseded and rests on that FRD quotes it in its Rows and that spec has started, meaning at least one other row it quotes carries a covers tag. |
| FR-CHAIN-01-11 | IF | IF a coverage waiver in the FRD gives no reason THEN the scan shall fail it. |
| FR-CHAIN-01-14 | IF | IF a covers tag without a slice names an FRD number that more than one slice has THEN the scan shall fail it as ambiguous and name the slice-prefixed form. |
| FR-CHAIN-01-15 | IF | IF status runs in the continuous-integration run on the main branch and a document became approved through a pull request whose merger is not one of the owners the project names, THEN status shall fail it and name the document and the merger. |
| FR-CHAIN-01-16 | IF | IF the merger cannot be known, because the project names no owners or no host answers, THEN status shall print "not verifiable" for the merger and claim nothing about who approved. |
| FR-CHAIN-01-17 | WHERE | WHERE a project is pinned to a format before 6, the one that adds the merger check, status shall print each failure as a warning and pass. |
| FR-CHAIN-01-18 | always | The drift check shall skip a built spec. |
| FR-CHAIN-01-19 | IF | IF an example, state or invariant of an approved FRD has no covers tag and no waiver, and at least one approved spec that is not superseded rests on that FRD, and every such spec is built, meaning every row it quotes carries a covers tag in the tests the scan reads, THEN the scan shall fail it as uncovered and shall no longer report it as pending. |
| FR-CHAIN-01-20 | WHEN | WHEN the trace report is asked for, the scan shall print one line per FRD id and test file that holds a covers tag, naming the ids that file tags, then one line per FRD id with the count of its rows that carry no covers tag and no waiver, and shall fail exactly as it does without the report. |
| FR-CHAIN-01-21 | WHERE | WHERE a project is pinned to a format before 6, the one that adds the rule of FR-CHAIN-01-19, the scan shall print the failure of that rule as a warning and pass. |
| FR-CHAIN-01-22 | always | The system shall hold the chain as one graph for the length of a run: each document and each row of a document as a node with a hash of its text, each test and each file a spec names as a node, and typed edges between them (rests on, quotes, covers, names, cites); nothing of it is stored. |
| FR-CHAIN-01-23 | always | Status, drift, trace and the gate shall read the chain from that graph, walk the documents nowhere else, and give the verdicts they gave before. |
| FR-CHAIN-01-24 | WHEN | WHEN the impact of a row is asked for, the system shall list every spec, test and file that reaches it by reverse edges, nearest first. |
| FR-CHAIN-01-25 | WHEN | WHEN orphans are asked for, the system shall list each example, state or invariant of an approved FRD that no spec quotes and no waiver covers, each ADR no TP cites, and each accepted request that no PRD, FRD or spec cites, by Rests on or a link, and no row of the decision register names, and shall fail nothing; a superseded FRD, a superseded request and a request that is not accepted are not listed. |
| FR-CHAIN-01-26 | IF | IF the rests-on edges of documents form a cycle THEN status shall fail it and name the documents on the cycle. |
| FR-CHAIN-01-27 | WHERE | WHERE a project is pinned to a format before 6, the one that adds the rule of FR-CHAIN-01-26, status shall print the failure of that rule as a warning and pass. |
| FR-CHAIN-01-28 | IF | IF a row a spec that is not built quotes is not found in its parent THEN status shall also print, as a warning, each test that tags that id and each file the spec names. |
| FR-CHAIN-01-29 | WHEN | WHEN independent specs are asked for, the system shall group the specs that are not built so that two specs share a group only through a shared path in their Files tables, and specs in different groups are independent. |
| FR-CHAIN-01-12 | WHEN | WHEN history is asked for a document, the system shall print one line per commit that touched it, newest first, from git, and shall write no file. |
| FR-CHAIN-01-13 | IF | IF a document carries a version number THEN the lint shall fail it. |
| FR-CHAIN-01-30 | WHEN | WHEN the Stop hook checks the chain status, the system shall report a drift failure only for a document that differs from HEAD in the working tree and for a document that rests on one, and shall report every other failure of status as before. |

## Rules and examples

| Rule | Text | Covers |
|---|---|---|
| RULE-1 | The fingerprint changes with the words of the body and with nothing else: not with line endings, trailing spaces, or the Status, Approval and Last change lines. | FR-CHAIN-01-1 |
| RULE-2 | An approved document has an Approval line directly under its Status line, written when the owner approves; a document approved without one passes with a warning. | FR-CHAIN-01-2, FR-CHAIN-01-3 |
| RULE-3 | An approved document whose body fingerprint differs from its record fails. | FR-CHAIN-01-4 |
| RULE-4 | An approved document whose parent fingerprint differs from its record is suspect and fails. | FR-CHAIN-01-5, FR-CHAIN-01-8 |
| RULE-5 | Clearing rewrites only the parent fingerprints, and only for a suspect approved document whose own body is unchanged. | FR-CHAIN-01-6, FR-CHAIN-01-7 |
| RULE-6 | Every covers tag names a defined id, with a slice prefix unless one slice has that FRD number. Every example, state and invariant of an approved FRD has a tag or a waiver with a reason, written "uncovered: \<id\> \<reason\>" in that FRD's Coverage waivers list, so the owner approves it with the FRD; a row with neither is pending until a started spec quotes it, and then it fails; it also fails once every approved spec that rests on the FRD is built, because then nothing is left to start it (D-42); built here means every row a spec quotes is tagged in the scanned tests, not that the tags are committed on the default branch, which status checks, and no slice is ever marked built by hand (owner, 2026-12-03). | FR-CHAIN-01-9, FR-CHAIN-01-10, FR-CHAIN-01-11, FR-CHAIN-01-14, FR-CHAIN-01-19, FR-CHAIN-01-21 |
| RULE-7 | History comes from git and is never stored in a document. | FR-CHAIN-01-12 |
| RULE-8 | No document carries a version number. | FR-CHAIN-01-13 |
| RULE-9 | An approval counts only when an owner the project names merged it; where that cannot be known, status says so and claims nothing. | FR-CHAIN-01-15, FR-CHAIN-01-16, FR-CHAIN-01-17 |
| RULE-10 | A built spec is history: drift skips it. | FR-CHAIN-01-18 |
| RULE-11 | The trace report shows which test file tags which ids of each FRD and how many rows of it have no tag, so the agent and the reviewer can paste it into their report; it changes no verdict. | FR-CHAIN-01-20 |
| RULE-12 | The chain is one graph per run, built once and read by status, drift, trace and the gate; it changes no verdict and stores nothing. | FR-CHAIN-01-22, FR-CHAIN-01-23 |
| RULE-13 | The impact of a row is what reaches it by reverse edges: the specs that quote it, the tests that tag it, the files those specs name. | FR-CHAIN-01-24 |
| RULE-14 | Loose pieces are listed and fail nothing; a cycle of rests-on edges fails. | FR-CHAIN-01-25, FR-CHAIN-01-26, FR-CHAIN-01-27 |
| RULE-15 | A changed quoted row reports what else rested on it, as a warning and never a failure. | FR-CHAIN-01-28 |
| RULE-16 | Two specs are independent when they share no path in their Files tables. | FR-CHAIN-01-29 |
| RULE-17 | A session is stopped for the drift of its own work: a document it changed, or one that rests on a document it changed. A stale document nobody changed never stops it; any other failure of status still does. | FR-CHAIN-01-30 |

| Example | Rule | Kind | Given | When | Then |
|---|---|---|---|---|---|
| EX-1 | RULE-1 | positive | Two files hold the same text, one with LF line endings and one with CRLF, and one line carries two trailing spaces | the fingerprint of each is computed | the two fingerprints are equal |
| EX-2 | RULE-1 | positive | A PRD has Status: Draft; a copy has Status: Approved (2026-11-21), an Approval line and a different Last change line | the fingerprint of each is computed | the two fingerprints are equal |
| EX-3 | RULE-1 | negative | A copy of a PRD has "shall" changed to "should" in one requirement | the fingerprint of each is computed | the two fingerprints differ |
| EX-4 | RULE-2 | positive | A PRD in draft rests on ../PRODUCT.md | the owner approves it on 2026-11-21 | line 3 reads "Approval: content \<12 characters\>; rests on ../PRODUCT.md \<12 characters\>", directly under "Status: Approved (2026-11-21)" |
| EX-33 | RULE-2 | negative | The machine's clock reads 20:00 on 2026-11-26 at UTC-6, which is 02:00 on 2026-11-27 in UTC, and a PRD in draft rests on ../PRODUCT.md | the owner approves it with no date given | line 1 reads "Status: Approved (2026-11-26)", the local day, not the UTC day |
| EX-34 | RULE-2 | positive | A PRD in draft rests on ../PRODUCT.md and the clock reads 2026-11-27 | the owner approves it with the date 2026-11-20 given, by either command | line 1 reads "Status: Approved (2026-11-20)" |
| EX-5 | RULE-2 | negative | A PRD says "Status: Approved (2026-11-21)" and has no Approval line | the check runs | the check passes with a warning "PRD.md: approved without an Approval line; approve it again to record one" |
| EX-6 | RULE-3 | negative | An approved FRD has one word of RULE-1 changed after approval, and its Last change line is updated | the check runs | it fails with "FRD-01-x.md: body changed since approval" |
| EX-7 | RULE-3 | positive | An approved FRD has only its Last change line changed after approval | the check runs | it passes |
| EX-8 | RULE-4 | negative | A PRD is approved resting on ../PRODUCT.md, then a requirement of PRODUCT.md is edited | the check runs on the PRD and status runs | the check fails with "suspect: ../PRODUCT.md changed since approval" and status lists the PRD as drift, cause "parent changed", parent ../PRODUCT.md |
| EX-9 | RULE-4 | positive | A PRD is approved resting on ../PRODUCT.md, then only PRODUCT.md's Last change line is edited | the check runs on the PRD | it passes |
| EX-10 | RULE-5 | positive | A PRD is suspect because ../PRODUCT.md changed, and its own body is unchanged | the owner clears it | the Approval line holds the current fingerprint of ../PRODUCT.md, every other line is unchanged, and the check passes |
| EX-11 | RULE-5 | negative | An approved PRD has its own body edited | the owner clears it | clear is refused with "body changed since approval: approve it again" and the file is unchanged |
| EX-12 | RULE-5 | negative | A PRD has Status: Draft | the owner clears it | clear is refused with "not approved: nothing to clear" and the file is unchanged |
| EX-13 | RULE-6 | positive | Approved FRD-01 defines EX-1 and EX-2, and tests carry "covers: FRD-01/EX-1" and "covers: FRD-01/EX-2" | the scan runs | it passes |
| EX-14 | RULE-6 | negative | A test carries "covers: FRD-01/EX-9" and FRD-01 defines no EX-9 | the scan runs | it fails with "dead tag FRD-01/EX-9" and names the test file |
| EX-15 | RULE-6 | negative | Approved FRD-01 defines EX-3 and EX-4, an approved spec resting on it quotes both, and a test tags EX-4 but none tags EX-3 | the scan runs | it fails with "uncovered: FRD-01/EX-3" |
| EX-24 | RULE-6 | boundary | Approved FRD-01 defines EX-3, no test tags it, and no approved spec quotes it | the scan runs | it passes with a note "pending: FRD-01/EX-3" |
| EX-16 | RULE-6 | boundary | Approved FRD-01 defines EX-3 and no test tags it, and its Coverage waivers list holds "uncovered: EX-3 needs a real clock" | the scan runs | it passes |
| EX-17 | RULE-6 | negative | Approved FRD-01's Coverage waivers list holds "uncovered: EX-3" with nothing after the id | the scan runs | it fails with "waiver without a reason: FRD-01/EX-3" |
| EX-22 | RULE-6 | negative | Slices chain and pickups both have an FRD-01, and a test carries "covers: FRD-01/EX-1" | the scan runs | it fails with "ambiguous tag FRD-01/EX-1: write chain/FRD-01/EX-1 or pickups/FRD-01/EX-1" |
| EX-23 | RULE-6 | positive | Slices chain and pickups both have an FRD-01, and a test carries "covers: chain/FRD-01/EX-1" | the scan runs | the tag counts as covering EX-1 of the chain FRD-01 |
| EX-18 | RULE-7 | positive | A PRD was committed on 2026-11-18 with subject "docs: draft" and on 2026-11-20 with subject "docs: approve" | history is asked for it | two lines print, 2026-11-20 first, each holding the date, the short commit id and the subject, and no file changes |
| EX-19 | RULE-7 | boundary | A PRD exists but was never committed | history is asked for it | it prints "no history: not committed yet" and no file changes |
| EX-20 | RULE-8 | negative | A PRD has the line "Version: 1.2" | the lint runs | it fails with "version number in a document" and names the line |
| EX-21 | RULE-8 | positive | A PRD says in its prose that a requirement is met "by the 0.3.0 release" | the lint runs | it passes: a release named in prose is not a document version |
| EX-25 | RULE-9 | negative | The project names the owner "ana", and a pull request merged by "ben" puts "Status: Approved (2026-11-27)" on docs/chain/PRD.md | status runs in the continuous-integration run on the main branch | it fails with "docs/chain/PRD.md: approved through a pull request merged by ben, not an owner" |
| EX-26 | RULE-9 | positive | The project names the owner "ana", and a pull request merged by "ana" approves docs/chain/PRD.md | status runs in the continuous-integration run on the main branch | it passes |
| EX-27 | RULE-9 | boundary | The project names no owners, and a pull request approves docs/chain/PRD.md | status runs | it prints "not verifiable: the project names no owners" and the merger check fails nothing |
| EX-28 | RULE-9 | boundary | The project is pinned to format 5 and a pull request merged by "ben" approves docs/chain/PRD.md | status runs in the continuous-integration run on the main branch | it passes and prints the failure as a warning |
| EX-31 | RULE-9 | boundary | The project names the owner "ana", no host answers, and a pull request approves docs/chain/PRD.md | status runs | it prints "not verifiable: no host answers" and fails nothing |
| EX-32 | RULE-6 | boundary | Approved FRD-01 defines EX-3 and EX-4, a spec resting on it that is Draft quotes both, and a test tags EX-4 but none tags EX-3 | the scan runs | it passes with a note "pending: FRD-01/EX-3", the same for a superseded spec |
| EX-35 | RULE-6 | negative | Approved FRD-01 defines EX-1, EX-2 and EX-3, one approved spec resting on it quotes only EX-1, and a test tags EX-1 | the scan runs | it fails with "uncovered: FRD-01/EX-2" and with "uncovered: FRD-01/EX-3", and prints no note for either |
| EX-36 | RULE-6 | boundary | The same FRD and spec, and a second approved spec resting on FRD-01 quotes EX-2 and no test tags EX-2 | the scan runs | it passes with a note "pending: FRD-01/EX-2" and a note "pending: FRD-01/EX-3", because not every spec is built |
| EX-37 | RULE-6 | boundary | The same as EX-35, and FRD-01's Coverage waivers list holds "uncovered: EX-3 needs a real clock" | the scan runs | it fails with "uncovered: FRD-01/EX-2" and not for EX-3 |
| EX-38 | RULE-6 | boundary | The same as EX-35, with DT-1 defined by FRD-01 and tagged by no test | the scan runs | it notes "untagged: FRD-01/DT-1" and does not fail it |
| EX-41 | RULE-6 | boundary | The same as EX-35, and the project is pinned to a format before 6, the one that adds the rule of FR-CHAIN-01-19 | the scan runs | it passes and prints the two failures as warnings |
| EX-39 | RULE-11 | positive | Approved FRD-01 defines EX-1, EX-2 and EX-3, a.test.ts tags EX-1 and b.test.ts tags EX-2, and nothing waives EX-3 | the trace report is asked for | it prints a line for FRD-01 and a.test.ts naming EX-1, a line for FRD-01 and b.test.ts naming EX-2, and a line "FRD-01: 1 untagged" |
| EX-40 | RULE-11 | boundary | Approved FRD-01 defines EX-1 and EX-2, no test tags either, and one approved spec resting on it quotes EX-1 and EX-2 | the trace report is asked for | it prints the line "FRD-01: 2 untagged" and no test file line, and the exit code is the one the scan gives without the report |
| EX-42 | RULE-12 | positive | FRD-01 defines EX-1, a spec rests on it, quotes EX-1 and names scripts/a.ts in its Files table, and a test tags EX-1 | the graph is built | it holds a node for the FRD, the row EX-1, the spec, the test and scripts/a.ts, with the edges spec rests on FRD, spec quotes EX-1, test covers EX-1 and spec names scripts/a.ts |
| EX-43 | RULE-12 | boundary | A chain of several documents | status runs | the chain is walked once for status, drift and the rest, not once for each |
| EX-44 | RULE-12 | negative | A spec quotes a row that its FRD no longer has | the graph is built and status runs | the graph has no quotes edge for that row, and status fails as before with "quoted row not found" |
| EX-45 | RULE-12 | boundary | The sources of drift, trace and the gate | a test reads them | none of them lists a folder or calls the chain walk itself: they take their documents from the graph |
| EX-46 | RULE-13 | positive | The chain of EX-42 | the impact of FRD-01 EX-1 is asked for | it lists the spec, then the test, then scripts/a.ts |
| EX-47 | RULE-13 | boundary | An FRD row that no spec quotes and no test tags | its impact is asked for | it prints "nothing rests on it" and exits 0 |
| EX-48 | RULE-13 | negative | FRD-01 defines no EX-99 | the impact of FRD-01 EX-99 is asked for | it fails and names EX-99 |
| EX-49 | RULE-14 | positive | An approved FRD defines EX-1 and EX-2, and its one spec quotes only EX-1 | orphans are asked for | it lists FRD-01 EX-2 as quoted by no spec and exits 0 |
| EX-50 | RULE-14 | boundary | The same, and the FRD's Coverage waivers list holds "uncovered: EX-2 needs a real clock" | orphans are asked for | it does not list EX-2 |
| EX-51 | RULE-14 | boundary | An ADR that no TP cites, and an accepted request that no PRD or FRD cites | orphans are asked for | it lists each of the two and exits 0 |
| EX-52 | RULE-14 | negative | Two TPs each name the other as the document they rest on | status runs | it fails and names both on the cycle |
| EX-53 | RULE-14 | boundary | The same, and the project is pinned to a format before 6 | status runs | it passes and prints the failure as a warning |
| EX-54 | RULE-15 | positive | A spec that is not built quotes EX-1, a row of its FRD that has since changed, a test tags FRD-01 EX-1, and the spec names scripts/a.ts | status runs | besides "quoted row not found" it prints a warning naming that test file and scripts/a.ts, and the warning does not change the exit code |
| EX-55 | RULE-15 | boundary | The same spec is built | status runs | it prints no such warning, because a built spec is history |
| EX-56 | RULE-16 | positive | Two specs that are not built, one naming scripts/a.ts and the other scripts/b.ts | independent specs are asked for | each is in its own group |
| EX-57 | RULE-16 | positive | The same, and both also name scripts/c.ts | independent specs are asked for | both are in one group |
| EX-58 | RULE-16 | boundary | A built spec and a spec that is not built both name scripts/a.ts | independent specs are asked for | the built spec is not listed, and the other is in a group of its own |
| EX-59 | RULE-1 | boundary | A text of 20,000 lines whose header holds a Links, a Status and an Approval line | its fingerprint is computed | it finishes in under 2 s on the CI runner and equals the fingerprint the same text gave before the speed fix, whatever the text |
| EX-60 | RULE-12 | boundary | A code file that three specs name in their Files tables | the graph is built | the file is read once |
| EX-61 | RULE-14 | boundary | An accepted request that no PRD or FRD cites, and an approved spec rests on it | orphans are asked for | it does not list the request |
| EX-62 | RULE-14 | boundary | An accepted request that nothing cites, and a row of the decision register names it | orphans are asked for | it does not list the request |
| EX-63 | RULE-14 | boundary | A superseded FRD defines EX-1, and no spec quotes it | orphans are asked for | it does not list FRD-01 EX-1 |
| EX-64 | RULE-14 | boundary | A request whose status is Open, and nothing cites it | orphans are asked for | it does not list the request |
| EX-65 | RULE-17 | negative | An approved spec fails drift, nobody changed it in the working tree, and the session edited only an unrelated request | the Stop hook runs | it exits 0 and reports nothing about that spec |
| EX-66 | RULE-17 | positive | An approved FRD is edited in the working tree and an approved spec that rests on it was not edited | the Stop hook runs | it exits 2 and names the spec as suspect because its parent changed |
| EX-67 | RULE-17 | boundary | An approved document holds an open question and nobody changed it | the Stop hook runs | it exits 2, because that is a failure of status that is not drift |
| EX-29 | RULE-10 | positive | A built spec quotes a row of an approved FRD, and the row changed after the spec was approved | the drift check runs | it reports nothing for that spec |
| EX-30 | RULE-10 | negative | A spec that is pending quotes a row of an approved FRD, and the row changed after the spec was approved | the drift check runs | it fails the spec as suspect, naming the FRD |

### Coverage waivers
None.

## Decision table
Applies to approved documents only; a draft is never checked for drift. The first row that matches wins, top to bottom.

| ID | Approval line present | Own body matches record | Parents match record | Result |
|---|---|---|---|---|
| DT-1 | yes | yes | yes | Pass |
| DT-2 | no | any | any | Pass with a warning: approved without an Approval line; approve it again to record one |
| DT-3 | yes | no | any | Fail: body changed since approval; the owner approves again |
| DT-4 | yes | yes | no | Fail: suspect, parent changed; the owner clears or approves again |

## States
A document is a draft or approved. Drift is found by the check, not stored: an approved document that no longer matches its record is drifted until the owner acts.

```mermaid
stateDiagram-v2
  [*] --> Draft
  Draft --> Approved: approve (record written)
  Approved --> Drifted: body edited or parent changed
  Drifted --> Approved: approve again
  Drifted --> Approved: clear (parent change only)
```

| ID | Transition | Allowed |
|---|---|---|
| ST-1 | Draft to Approved | Yes, by the owner's approval, which writes the record |
| ST-2 | Drifted to Approved by clear, when the parent changed | Yes, and only the parent fingerprints change |
| ST-3 | Drifted to Approved by clear, when the body changed | No: the owner approves again |
| ST-4 | Draft to Approved by clear | No: nothing to clear |

## Invariants
n/a: the repository keeps no invariants register yet; RULE-1 to RULE-10 are covered by the examples.

## Quality criteria

| ID | Characteristic (ISO/IEC 25010) | Criterion |
|---|---|---|
| QC-1 | Functional suitability | All 64 examples pass in the test run: 64 of 64, and the scan reports 0 uncovered examples of this FRD. |
| QC-2 | Performance efficiency | The drift check of a generated chain of 200 documents finishes in under 2 s on the CI runner, measured in one test. |
| QC-3 | Compatibility | EX-1 passes on both CI systems (Windows and Linux): equal fingerprints for LF and CRLF copies. |
| QC-4 | Interaction capability | Every failure message names the document, the cause and the owner's next step, asserted in one test per row of the decision table. |
| QC-5 | Reliability | A refused clear leaves the file byte-identical, asserted in EX-11 and EX-12. |
| QC-6 | Security | The record detects change and does not prove who approved; status does in the continuous-integration run, by comparing the merger to the owners the project names, asserted in EX-25 and EX-26. |
| QC-7 | Maintainability | The scan reports 0 dead tags and 0 uncovered examples for this FRD at approval. |
| QC-8 | Flexibility | n/a: the ignored lines and the fingerprint length are fixed, not settings. |
| QC-9 | Safety | n/a: a wrong result delays an approval and endangers nobody. |

## Cross-cutting
n/a: the repository keeps no cross-cutting register yet.

## Information
Reads: the body, status line and parent link of every document; the covers tags in test files, the coverage waivers in each FRD; the commit log of each document; the owners the project names, and the merger of each pull request that approved a document. Keeps: one Approval line per approved document. A fingerprint is the first 12 characters of the base64url form of the SHA-256 of the normalized body. The record format is "Approval: content \<h\>; rests on \<path\> \<h\>", one "rests on" part per parent, with the path relative to the document's folder.

## Open questions
None.

## Acceptance criteria
Generated from the examples, decision table and states; never edited by hand.

- **AC-1** (EX-1): Given Two files hold the same text, one with LF line endings and one with CRLF, and one line carries two trailing spaces, when the fingerprint of each is computed, then the two fingerprints are equal.
- **AC-2** (EX-2): Given A PRD has Status: Draft; a copy has Status: Approved (2026-11-21), an Approval line and a different Last change line, when the fingerprint of each is computed, then the two fingerprints are equal.
- **AC-3** (EX-3): Given A copy of a PRD has "shall" changed to "should" in one requirement, when the fingerprint of each is computed, then the two fingerprints differ.
- **AC-4** (EX-4): Given A PRD in draft rests on ../PRODUCT.md, when the owner approves it on 2026-11-21, then line 3 reads "Approval: content \<12 characters\>; rests on ../PRODUCT.md \<12 characters\>", directly under "Status: Approved (2026-11-21)".
- **AC-5** (EX-5): Given A PRD says "Status: Approved (2026-11-21)" and has no Approval line, when the check runs, then the check passes with a warning "PRD.md: approved without an Approval line; approve it again to record one".
- **AC-6** (EX-6): Given An approved FRD has one word of RULE-1 changed after approval, and its Last change line is updated, when the check runs, then it fails with "FRD-01-x.md: body changed since approval".
- **AC-7** (EX-7): Given An approved FRD has only its Last change line changed after approval, when the check runs, then it passes.
- **AC-8** (EX-8): Given A PRD is approved resting on ../PRODUCT.md, then a requirement of PRODUCT.md is edited, when the check runs on the PRD and status runs, then the check fails with "suspect: ../PRODUCT.md changed since approval" and status lists the PRD as drift, cause "parent changed", parent ../PRODUCT.md.
- **AC-9** (EX-9): Given A PRD is approved resting on ../PRODUCT.md, then only PRODUCT.md's Last change line is edited, when the check runs on the PRD, then it passes.
- **AC-10** (EX-10): Given A PRD is suspect because ../PRODUCT.md changed, and its own body is unchanged, when the owner clears it, then the Approval line holds the current fingerprint of ../PRODUCT.md, every other line is unchanged, and the check passes.
- **AC-11** (EX-11): Given An approved PRD has its own body edited, when the owner clears it, then clear is refused with "body changed since approval: approve it again" and the file is unchanged.
- **AC-12** (EX-12): Given A PRD has Status: Draft, when the owner clears it, then clear is refused with "not approved: nothing to clear" and the file is unchanged.
- **AC-13** (EX-13): Given Approved FRD-01 defines EX-1 and EX-2, and tests carry "covers: FRD-01/EX-1" and "covers: FRD-01/EX-2", when the scan runs, then it passes.
- **AC-14** (EX-14): Given A test carries "covers: FRD-01/EX-9" and FRD-01 defines no EX-9, when the scan runs, then it fails with "dead tag FRD-01/EX-9" and names the test file.
- **AC-15** (EX-15): Given Approved FRD-01 defines EX-3 and EX-4, an approved spec resting on it quotes both, and a test tags EX-4 but none tags EX-3, when the scan runs, then it fails with "uncovered: FRD-01/EX-3".
- **AC-16** (EX-16): Given Approved FRD-01 defines EX-3 and no test tags it, and its Coverage waivers list holds "uncovered: EX-3 needs a real clock", when the scan runs, then it passes.
- **AC-17** (EX-17): Given Approved FRD-01's Coverage waivers list holds "uncovered: EX-3" with nothing after the id, when the scan runs, then it fails with "waiver without a reason: FRD-01/EX-3".
- **AC-18** (EX-18): Given A PRD was committed on 2026-11-18 with subject "docs: draft" and on 2026-11-20 with subject "docs: approve", when history is asked for it, then two lines print, 2026-11-20 first, each holding the date, the short commit id and the subject, and no file changes.
- **AC-19** (EX-19): Given A PRD exists but was never committed, when history is asked for it, then it prints "no history: not committed yet" and no file changes.
- **AC-20** (EX-20): Given A PRD has the line "Version: 1.2", when the lint runs, then it fails with "version number in a document" and names the line.
- **AC-21** (EX-21): Given A PRD says in its prose that a requirement is met "by the 0.3.0 release", when the lint runs, then it passes: a release named in prose is not a document version.
- **AC-22** (EX-22): Given Slices chain and pickups both have an FRD-01, and a test carries "covers: FRD-01/EX-1", when the scan runs, then it fails with "ambiguous tag FRD-01/EX-1: write chain/FRD-01/EX-1 or pickups/FRD-01/EX-1".
- **AC-23** (EX-23): Given Slices chain and pickups both have an FRD-01, and a test carries "covers: chain/FRD-01/EX-1", when the scan runs, then the tag counts as covering EX-1 of the chain FRD-01.
- **AC-24** (DT-1): Given an approved document with an Approval line, whose body matches and whose parents matches, when the check runs, then it passes.
- **AC-25** (DT-2): Given an approved document without an Approval line, when the check runs, then it passes with a warning: approved without an Approval line; approve it again to record one.
- **AC-26** (DT-3): Given an approved document with an Approval line, whose body differs and whose parents are any, when the check runs, then it fails: body changed since approval; the owner approves again.
- **AC-27** (DT-4): Given an approved document with an Approval line, whose body matches and whose parents differs, when the check runs, then it fails: suspect, parent changed; the owner clears or approves again.
- **AC-28** (ST-1): Given the transition "Draft to Approved", then it is allowed, by the owner's approval, which writes the record.
- **AC-29** (ST-2): Given the transition "Drifted to Approved by clear, when the parent changed", then it is allowed, and only the parent fingerprints change.
- **AC-30** (ST-3): Given the transition "Drifted to Approved by clear, when the body changed", then it is refused: the owner approves again.
- **AC-31** (ST-4): Given the transition "Draft to Approved by clear", then it is refused: nothing to clear.
- **AC-32** (EX-24): Given Approved FRD-01 defines EX-3, no test tags it, and no approved spec quotes it, when the scan runs, then it passes with a note "pending: FRD-01/EX-3".
- **AC-33** (EX-25): Given The project names the owner "ana", and a pull request merged by "ben" puts "Status: Approved (2026-11-27)" on docs/chain/PRD.md, when status runs in the continuous-integration run on the main branch, then it fails with "docs/chain/PRD.md: approved through a pull request merged by ben, not an owner".
- **AC-34** (EX-26): Given The project names the owner "ana", and a pull request merged by "ana" approves docs/chain/PRD.md, when status runs in the continuous-integration run on the main branch, then it passes.
- **AC-35** (EX-27): Given The project names no owners, and a pull request approves docs/chain/PRD.md, when status runs, then it prints "not verifiable: the project names no owners" and the merger check fails nothing.
- **AC-36** (EX-28): Given The project is pinned to format 5 and a pull request merged by "ben" approves docs/chain/PRD.md, when status runs in the continuous-integration run on the main branch, then it passes and prints the failure as a warning.
- **AC-37** (EX-29): Given A built spec quotes a row of an approved FRD, and the row changed after the spec was approved, when the drift check runs, then it reports nothing for that spec.
- **AC-41** (EX-33): Given The machine's clock reads 20:00 on 2026-11-26 at UTC-6, which is 02:00 on 2026-11-27 in UTC, and a PRD in draft rests on ../PRODUCT.md, when the owner approves it with no date given, then line 1 reads "Status: Approved (2026-11-26)", the local day, not the UTC day.
- **AC-42** (EX-34): Given A PRD in draft rests on ../PRODUCT.md and the clock reads 2026-11-27, when the owner approves it with the date 2026-11-20 given, by either command, then line 1 reads "Status: Approved (2026-11-20)".
- **AC-39** (EX-31): Given The project names the owner "ana", no host answers, and a pull request approves docs/chain/PRD.md, when status runs, then it prints "not verifiable: no host answers" and fails nothing.
- **AC-40** (EX-32): Given Approved FRD-01 defines EX-3 and EX-4, a spec resting on it that is Draft quotes both, and a test tags EX-4 but none tags EX-3, when the scan runs, then it passes with a note "pending: FRD-01/EX-3", the same for a superseded spec.
- **AC-38** (EX-30): Given A spec that is pending quotes a row of an approved FRD, and the row changed after the spec was approved, when the drift check runs, then it fails the spec as suspect, naming the FRD.
- **AC-43** (EX-35): Given Approved FRD-01 defines EX-1, EX-2 and EX-3, one approved spec resting on it quotes only EX-1, and a test tags EX-1, when the scan runs, then it fails with "uncovered: FRD-01/EX-2" and with "uncovered: FRD-01/EX-3", and prints no note for either.
- **AC-44** (EX-36): Given The same FRD and spec, and a second approved spec resting on FRD-01 quotes EX-2 and no test tags EX-2, when the scan runs, then it passes with a note "pending: FRD-01/EX-2" and a note "pending: FRD-01/EX-3", because not every spec is built.
- **AC-45** (EX-37): Given The same as EX-35, and FRD-01's Coverage waivers list holds "uncovered: EX-3 needs a real clock", when the scan runs, then it fails with "uncovered: FRD-01/EX-2" and not for EX-3.
- **AC-46** (EX-38): Given The same as EX-35, with DT-1 defined by FRD-01 and tagged by no test, when the scan runs, then it notes "untagged: FRD-01/DT-1" and does not fail it.
- **AC-47** (EX-39): Given Approved FRD-01 defines EX-1, EX-2 and EX-3, a.test.ts tags EX-1 and b.test.ts tags EX-2, and nothing waives EX-3, when the trace report is asked for, then it prints a line for FRD-01 and a.test.ts naming EX-1, a line for FRD-01 and b.test.ts naming EX-2, and a line "FRD-01: 1 untagged".
- **AC-48** (EX-40): Given Approved FRD-01 defines EX-1 and EX-2, no test tags either, and one approved spec resting on it quotes EX-1 and EX-2, when the trace report is asked for, then it prints the line "FRD-01: 2 untagged" and no test file line, and the exit code is the one the scan gives without the report.
- **AC-49** (EX-41): Given The same as EX-35, and the project is pinned to a format before 6, the one that adds the rule of FR-CHAIN-01-19, when the scan runs, then it passes and prints the two failures as warnings.
- **AC-50** (EX-42): Given FRD-01 defines EX-1, a spec rests on it, quotes EX-1 and names scripts/a.ts in its Files table, and a test tags EX-1, when the graph is built, then it holds a node for the FRD, the row EX-1, the spec, the test and scripts/a.ts, with the edges spec rests on FRD, spec quotes EX-1, test covers EX-1 and spec names scripts/a.ts.
- **AC-51** (EX-43): Given A chain of several documents, when status runs, then the chain is walked once for status, drift and the rest, not once for each.
- **AC-52** (EX-44): Given A spec quotes a row that its FRD no longer has, when the graph is built and status runs, then the graph has no quotes edge for that row, and status fails as before with "quoted row not found".
- **AC-53** (EX-45): Given The sources of drift, trace and the gate, when a test reads them, then none of them lists a folder or calls the chain walk itself: they take their documents from the graph.
- **AC-54** (EX-46): Given The chain of EX-42, when the impact of FRD-01 EX-1 is asked for, then it lists the spec, then the test, then scripts/a.ts.
- **AC-55** (EX-47): Given An FRD row that no spec quotes and no test tags, when its impact is asked for, then it prints "nothing rests on it" and exits 0.
- **AC-56** (EX-48): Given FRD-01 defines no EX-99, when the impact of FRD-01 EX-99 is asked for, then it fails and names EX-99.
- **AC-57** (EX-49): Given An approved FRD defines EX-1 and EX-2, and its one spec quotes only EX-1, when orphans are asked for, then it lists FRD-01 EX-2 as quoted by no spec and exits 0.
- **AC-58** (EX-50): Given The same, and the FRD's Coverage waivers list holds "uncovered: EX-2 needs a real clock", when orphans are asked for, then it does not list EX-2.
- **AC-59** (EX-51): Given An ADR that no TP cites, and an accepted request that no PRD or FRD cites, when orphans are asked for, then it lists each of the two and exits 0.
- **AC-60** (EX-52): Given Two TPs each name the other as the document they rest on, when status runs, then it fails and names both on the cycle.
- **AC-61** (EX-53): Given The same, and the project is pinned to a format before 6, when status runs, then it passes and prints the failure as a warning.
- **AC-62** (EX-54): Given A spec that is not built quotes EX-1, a row of its FRD that has since changed, a test tags FRD-01 EX-1, and the spec names scripts/a.ts, when status runs, then besides "quoted row not found" it prints a warning naming that test file and scripts/a.ts, and the warning does not change the exit code.
- **AC-63** (EX-55): Given The same spec is built, when status runs, then it prints no such warning, because a built spec is history.
- **AC-64** (EX-56): Given Two specs that are not built, one naming scripts/a.ts and the other scripts/b.ts, when independent specs are asked for, then each is in its own group.
- **AC-65** (EX-57): Given The same, and both also name scripts/c.ts, when independent specs are asked for, then both are in one group.
- **AC-66** (EX-58): Given A built spec and a spec that is not built both name scripts/a.ts, when independent specs are asked for, then the built spec is not listed, and the other is in a group of its own.
- **AC-67** (EX-59): Given A text of 20,000 lines whose header holds a Links, a Status and an Approval line, when its fingerprint is computed, then it finishes in under 2 s on the CI runner and equals the fingerprint the same text gave before the speed fix, whatever the text.
- **AC-68** (EX-60): Given A code file that three specs name in their Files tables, when the graph is built, then the file is read once.
- **AC-69** (EX-61): Given An accepted request that no PRD or FRD cites, and an approved spec rests on it, when orphans are asked for, then it does not list the request.
- **AC-70** (EX-62): Given An accepted request that nothing cites, and a row of the decision register names it, when orphans are asked for, then it does not list the request.
- **AC-71** (EX-63): Given A superseded FRD defines EX-1, and no spec quotes it, when orphans are asked for, then it does not list FRD-01 EX-1.
- **AC-72** (EX-64): Given A request whose status is Open, and nothing cites it, when orphans are asked for, then it does not list the request.
- **AC-73** (EX-65): Given An approved spec fails drift, nobody changed it in the working tree, and the session edited only an unrelated request, when the Stop hook runs, then it exits 0 and reports nothing about that spec.
- **AC-74** (EX-66): Given An approved FRD is edited in the working tree and an approved spec that rests on it was not edited, when the Stop hook runs, then it exits 2 and names the spec as suspect because its parent changed.
- **AC-75** (EX-67): Given An approved document holds an open question and nobody changed it, when the Stop hook runs, then it exits 2, because that is a failure of status that is not drift.
