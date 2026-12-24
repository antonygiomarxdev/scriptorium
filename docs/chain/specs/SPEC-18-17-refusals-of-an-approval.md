# SPEC-18-17: The refusals of an approval, as one function

Status: Approved (2026-12-24)
Approval: content I4xYqlGufxd0; rests on ../tp/TP-18-reviewed-before-approval.md 9u3dxUzxUhXi
Rests on: ../tp/TP-18-reviewed-before-approval.md
Blocked by: SPEC-18-9, SPEC-18-10, SPEC-18-16

## Summary
`approvalRefusal` in `scripts/review-doc.ts` says why a document may not be approved, or nothing when it may: its review, the documents it rests on or quotes, then its done command. No command calls it yet, so `approve` stays as it is until SPEC-18-18. First of the two specs of step B-11 of TP-18.

Last change: 2026-12-24, a spec may quote each of the five registries, and a folder is not a document; before that 2026-12-23, first draft

## Rows
Quoted from: ../frd/FRD-18-reviewed-before-approval.md

| EX-16 | RULE-4 | positive | A draft PRD whose review lists no gap, and then only its Last change line is edited | `approve` runs | it approves |
| EX-18 | RULE-4 | negative | A draft PRD whose review matches it and lists 1 gap, and another whose review lists 2 | `approve` runs on each | it refuses the first with "the last review lists 1 gap: close it and run review-doc again" and the second with "the last review lists 2 gaps: close them and run review-doc again" |
| EX-19 | RULE-4 | boundary | An FRD approved before this feature, with its Approval line, no review record and no edit since, whose PRD was changed and approved again | `approve` runs on the FRD | it approves |
| EX-20 | RULE-5 | positive | A reviewed spec that rests on `docs/CHECKS.md` and whose done command fails, and a reviewed FRD whose PRD is approved but has no Approval line | `approve` runs on each | it approves both |
| EX-21 | RULE-5 | negative | A reviewed FRD whose PRD is a draft | `approve` runs on the FRD | it refuses with "docs/chain/PRD.md is Draft: approve it first" |
| EX-22 | RULE-5 | negative | A reviewed FRD whose PRD says Approved and was edited since | `approve` runs on the FRD | it refuses with "docs/chain/PRD.md changed since its approval: approve it again first" |
| EX-25 | RULE-6 | boundary | A draft spec reviewed with no gap while its done command failed, and then a test file is changed so that the command exits 0 | `approve` runs | it refuses with "the done command already passes: <command>" |
| EX-27 | RULE-6 | boundary | A spec in a project at format 5 that rests on a TP, whose approval is committed and whose EX and DT rows, quoted from an FRD, are all tagged in `src/book.test.ts`, set to Draft with one sentence changed and reviewed with no gap; its done command exits 0 | `approve` runs | it approves without running the command |
| EX-31 | RULE-5 | negative | `docs/pickups/frd/FRD-01-book-a-slot.md` is a draft, and three reviewed specs: one at format 5 that rests on an approved TP and quotes that FRD, and two of a project at format 1, with no `Rests on:` line: `docs/pickups/specs/SPEC-01-book-a-slot.md`, and `docs/pickups/specs/SPEC-02-cancel-a-booking.md`, whose FRD is approved and whose TP, `docs/pickups/tp/TP-02-cancel-a-booking.md`, is a draft | `approve` runs on each | it refuses the first two with "docs/pickups/frd/FRD-01-book-a-slot.md is Draft: approve it first" and the third with "docs/pickups/tp/TP-02-cancel-a-booking.md is Draft: approve it first" |

## Files
| Path | Create or change | Holds |
|---|---|---|
| `scripts/review-doc.ts` | Create or change | SPEC-18-8 creates it; this run adds `approvalRefusal` and splits two functions out of `reviewCommand` (every row) |
| `scripts/mutation.ts` | Change | `"test/approval-refusal.test.ts"` added to the list of `"scripts/review-doc.ts"` in the `MAP` |
| `.changeset/approval-refusal.md` | Create | An empty changeset, the two lines `---` and `---`: nobody notices this step |
| `test/reviewed.ts` | Create | The helper `reviewed` under Build, which SPEC-18-18 uses too |
| `test/approval-refusal.test.ts` | Create | The cases under Test cases (every row) |

## Reuses
- `scripts/check.ts` `chainStatus`: the documents of a project, each with its `kind`, `status`, `by`, `parent` and `also`; and `docStatus`, the status of a document that `chainStatus` does not list.
- `scripts/drift.ts` `driftReport`: the approved documents that changed, with the cause; and `headerLine`, `same`, `fingerprint`, for the header Approval line, and whether it fits the text.
- Built by earlier specs: `lastApproved(doc)` of scripts/history.ts (SPEC-18-2); `writeRecord(root, doc, record, home)` of src/review/record.ts (SPEC-18-3); `readRecord(root, doc)` of src/review/index.ts (SPEC-18-6); `reviewCommand` of scripts/review-doc.ts, which already lists the documents a document rests on (SPEC-18-8) and runs the done command (SPEC-18-9).

## Tests first
EX-16, EX-18, EX-19, EX-20, EX-21, EX-22, EX-25, EX-27, EX-31, as the cases below in `test/approval-refusal.test.ts`, written before the code, each under a comment `// covers: chain/FRD-18/EX-n` with the id it names. The file fails before the build because `scripts/review-doc.ts` does not export `approvalRefusal`. No test starts a reader.

## Test cases
T(status) is the text `# T`, `Status: <status>`, `## Summary`, `s`, with a blank line between each; OK is `Approved (2026-12-20)`. PROJECT is a temporary folder with ".scriptorium/config.json" `{"format":5,"reviewModel":"m"}` and, each T(OK), "docs/PRODUCT.md", "docs/tp/TP.md", PRD "docs/a/PRD.md", TP "docs/a/tp/TP-01-x.md" and FRD "docs/a/frd/FRD-01-x.md". SPEC is "docs/a/specs/SPEC-01-1-x.md": `# S`, `Status: Draft`, `Rests on: ../tp/TP-01-x.md`, and a `## Done when` section with `` `exit 1` ``. Each case changes only what it names. A call is `approvalRefusal(join(root, <document>), root, <its text>)`; "passes" means `undefined`. The document asked about has a record with no gap of its text, from `reviewed`, unless the case says otherwise. NO is `no review of this version: run review-doc`. Run git with `-c user.name=t -c user.email=t@example.com -c commit.gpgsign=false`.
1. EX-16. PRD is T(Draft) with a line `Last change: 2026-12-20, x`. No record: NO. Reviewed, then that line set to `Last change: 2026-12-21, y`: passes. Then a line `More.` added: NO. The record file holding `{`: NO.
2. EX-18. PRD is T(Draft). A record with 1 gap: `the last review lists 1 gap: close it and run review-doc again`; with 2: `the last review lists 2 gaps: close them and run review-doc again`. With 2 gaps, and `More.` added to PRD after it: NO.
3. EX-19, FRD, no record, no repository. Approve PRD and FRD with the function `approve` of `scripts/drift.ts`, add `More.` to PRD and approve it again: passes; with a record of 1 gap: passes too, and that record is then removed. FRD with `More.` added: NO. FRD as T(Draft), its approval gone: NO; the same once the approved text was committed: passes. In a new PROJECT with no repository, FRD as T(OK), with no Approval line: NO.
4. EX-20. SPEC with `Rests on: ../../CHECKS.md`, a file that holds `# C`: passes; without that file: `the document it rests on does not exist: docs/CHECKS.md`. SPEC on TP, with `Quoted from: ../../DECISIONS.md` in its own `## Rows` section, a file that holds `# D`: passes; the same with `../../GLOSSARY.md` and with `../../decisions/2026-12.md`; with `../../decisions/n.md`, which holds `# D`: `docs/decisions/n.md has no valid Status line: write Status: Draft, then approve it first`. FRD as T(Draft), its PRD approved with no Approval line: passes.
5. EX-21, FRD as T(Draft), by PRD. T(Draft): `docs/a/PRD.md is Draft: approve it first`. No file: `the document it rests on does not exist: docs/a/PRD.md`. T(`Superseded by ../b/PRD.md (2026-12-20)`): `docs/a/PRD.md is superseded by docs/b/PRD.md: rest on the replacement`. T(`Approved`), with no date: `docs/a/PRD.md has no valid Status line: write Status: Draft, then approve it first`. SPEC with `Rests on: ../tp`, a folder: `the document it rests on does not exist: docs/a/tp`.
6. EX-22, FRD as T(Draft). Approve PRODUCT, then PRD, with the function `approve`. PRODUCT with `More.` added: passes, since only the parent of PRD changed. PRD with `More.` added: `docs/a/PRD.md changed since its approval: approve it again first`.
7. EX-21, SPEC on other kinds. On "docs/requests/REQ-6-x.md": `Status: Accepted` passes; `Status: Open` gives `REQ-6 is Open, not accepted: a document resting on a request needs it accepted`. On "docs/adr/ADR-001-x.md", with the word under `## Status`: `Accepted` passes; `Proposed` gives `docs/adr/ADR-001-x.md is not accepted: the owner accepts it under its Status heading first`; `Superseded` and `Rejected` give `docs/adr/ADR-001-x.md is <that word>: rest on another document`; `Rejected` with `"legacyAdrsThrough":1` in the configuration passes. SPEC still resting on TP, with `Quoted from: ../../notes/n.md` in its own `## Rows` section, a file that `chainStatus` does not list: T(OK) passes; `# N` alone gives the "has no valid Status line" text of case 5 for `docs/notes/n.md`; T(OK) with `Approval: content AAAAAAAAAAAA` under its status line gives the text of case 6 for `docs/notes/n.md`.
8. EX-31, as the row says, in the slice "docs/pickups" with a PRD, the FRD and TP of numbers 01 and 02, all T(OK) but the two drafts. The first spec is "SPEC-01-1-x.md", format 5, with `Quoted from: ../frd/FRD-01-book-a-slot.md`; the other two are T(Draft) at `{"format":1}`. "SPEC-07-x.md", T(Draft) at format 1, with neither an FRD nor a TP of its number: passes.
9. EX-21, the order. TP as T(Draft): with FRD and "docs/tp/TP.md" both T(Draft), `docs/a/frd/FRD-01-x.md is Draft: approve it first`; with only "docs/tp/TP.md" T(Draft), `docs/tp/TP.md is Draft: approve it first`. SPEC with `` `exit 0` `` and TP as T(Draft): NO with no record, `docs/a/tp/TP-01-x.md is Draft: approve it first` with one.
10. EX-25. SPEC with `` `bun a.test.ts` ``, a file in the root that sets `process.exitCode = 1`: passes; changed to set 0: `the done command already passes: bun a.test.ts`. With two commands: `Done when must hold exactly one backticked command`. With `` `exit 0` `` and the header line `Stays green: r`: passes.
11. EX-27. SPEC with `` `bun ran.ts` ``, a script that writes "ran.txt" and exits 0, and a `## Rows` section with `Quoted from: ../frd/FRD-01-x.md` and the rows `| EX-3 | a |` and `| DT-1 | b |`, which FRD holds too. "src/book.test.ts" tags both rows: build the word in two pieces, `"cov" + "ers: a/FRD-01/EX-3"`, or the scan of this repository reads it as a real tag. Approve SPEC with the function `approve`, commit, set it to Draft with a line `More.` and review it: passes, and there is no "ran.txt". With only EX-3 tagged: `the done command already passes: bun ran.ts`.
12. EX-21, names. "docs/café/frd/FRD-01-x.md" and "docs/café/PRD.md", both T(Draft): `docs/café/PRD.md is Draft: approve it first`. Only where the path opens (`existsSync`), both of these: FRD and PRD as T(Draft), asked as "DOCS/A/FRD/frd-01-X.md": the text of case 5; and SPEC with `Rests on: ../FRD/frd-01-X.md` and FRD as T(Draft): `docs/a/frd/FRD-01-x.md is Draft: approve it first`.

## Build
```ts
export async function approvalRefusal(doc: string, root: string, text: string): Promise<string | undefined>;
function restingOn(root: string, name: string, text: string): string[]; // the names of the documents it rests on or quotes, each once, in order, also those that do not exist
function runDone(root: string, name: string, text: string, approved: string | undefined): Promise<{ refusal: string } | { done: string } | undefined>; // undefined: the command must not run
export function reviewed(root: string, doc: string, gaps = 0): void; // test/reviewed.ts: writes the record of the text that doc, relative to root, holds now
```
1. Move two parts of `reviewCommand` into `restingOn` and `runDone` and call them there: its lines, their order and its tests do not change. `reviewCommand` still names only the documents that exist. `approved` is what `lastApproved` gave.
2. `approvalRefusal` turns `root`, `doc` and every document it names into the spelling on disk, and into a name relative to the root with forward slashes, with the function that `reviewCommand` uses. It judges `text`, never the file read again, and stops at the first refusal, in this order: the review, the documents of `restingOn`, `runDone`. The review: nothing is asked when `lastApproved` has the same `fingerprint` as `text`, whatever record there is. Else no record, or one whose `content` is not that fingerprint, is NO, and `gaps` over 0 gives the text of case 2.
3. Each document of `restingOn`, in order; the first line that fits decides. `<path>` is its name. Its kind and status come from `chainStatus`, or, when it is not listed there, from `kindOf` of its path under docs/ and `docStatus`:
   - It does not exist, or it is a folder: `the document it rests on does not exist: <path>`. It is a registry, or its status is `legacy`: passes. A registry is a file whose name matches `/^(CHECKS|CROSS-CUTTING|DECISIONS|GLOSSARY|INVARIANTS)\.md$/`, the five that the skills say have no approval, or one right in `docs/decisions/` named like `2026-12.md`, where the rows of DECISIONS.md go once absorbed. It passes on either line: `checkSpec` already fails a spec that rests on DECISIONS.md, GLOSSARY.md or a file of `docs/decisions/` instead of quoting it.
   - A request: passes when approved, else the text of case 7, with its number and its status. An ADR: passes when approved; `Superseded` or `Rejected`, then any other status, give the texts of case 7.
   - `Superseded`: the text of case 5; `by` is written relative to that document, so resolve it with `fromDoc`. Then `missing`, then `Draft`: the texts of case 5.
   - Changed: `driftReport` gives it the cause `body`, or `chainStatus` does not list it and its header Approval line, read as `lastApproved` does, does not match its text (`same`): the text of case 6. Anything else passes, also the causes `parent` and `missing`.
4. Traps. `parents()` of `scripts/drift.ts` leaves out a document that does not exist, so do not use it. Import only from the door of `src/review`; `test/reviewed.ts` may import `src/review/record.ts`. Do not touch `scripts/check.ts` or `scripts/drift.ts`. Print nothing and never call `process.exit`. No branch on the operating system. Leave `bun test test/review-command.test.ts`, `bun test test/review-doc-command.test.ts`, `bun run typecheck` and `bun run format:check` passing.

## Done when
`bun test test/approval-refusal.test.ts --timeout 120000 && bun test test/mutation.test.ts test/borders.test.ts test/no-system-branches.test.ts --timeout 120000`

## Out of scope
Calling it from `approve`, and the refusals of a request, of a file outside `docs/` and of one with no Status line (SPEC-18-18).

## Open questions
None.
