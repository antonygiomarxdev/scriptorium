# SPEC-18-18: Every command that approves refuses what was not reviewed

Status: Approved (2026-12-24)
Approval: content znV0sE2MWbdM; rests on ../tp/TP-18-reviewed-before-approval.md 9u3dxUzxUhXi
Rests on: ../tp/TP-18-reviewed-before-approval.md
Blocked by: SPEC-18-10, SPEC-18-16, SPEC-18-17

## Summary
`check.ts approve` asks `approvalRefusal` before it writes, and `drift.ts approve` starts `check.ts approve`, as `scriptorium approve` already does, so all three refuse alike. The five existing tests that approve by a command get a review record in the same change, or the suite fails. Last spec of step B-11 of TP-18.

Last change: 2026-12-23, first draft

## Rows
Quoted from: ../frd/FRD-18-reviewed-before-approval.md

| EX-3 | RULE-1 | boundary | A draft FRD whose row EX-1 is edited while the reader works, and a reader that finds no gap | `review-doc` ends, then `approve` runs | the record holds the fingerprint from before the edit, and `approve` refuses with "no review of this version: run review-doc" |
| EX-17 | RULE-4 | negative | A draft PRD in a project at format 1, whose review lists no gap, and then one requirement is edited | each command that approves runs | each refuses with "no review of this version: run review-doc", exits 1 and leaves the file unchanged |
| EX-23 | RULE-6 | positive | A draft spec whose done command needs a package in an ignored folder of the project, and exits 1 because its test file does not exist yet | `review-doc` runs and finds no gap, then `approve` runs | the reader and the record get the command's output, which names the missing test file and not the package, and `approve` approves |
| EX-29 | RULE-6 | boundary | A draft spec in a project at format 1, with a "Done when:" line in each task | `review-doc` runs and finds no gap, then `approve` runs | no done command is run, and `approve` approves |

## Files
| Path | Create or change | Holds |
|---|---|---|
| `scripts/check.ts` | Change | The `approve` branch: the refusals and their order, the path as it is on disk, the `FAIL` line (EX-3, EX-17, EX-23, EX-29) |
| `scripts/drift.ts` | Change | `approve` on its command line starts `check.ts`; the function `approve` takes the text that was checked (EX-3, EX-17) |
| `scripts/mutation.ts` | Change | `"test/approve-command.test.ts"` added to the lists of `"scripts/check.ts"` and `"scripts/drift.ts"` in the `MAP` |
| `test/approve-command.test.ts` | Create | The cases under Test cases (EX-3, EX-17, EX-23, EX-29) |
| `test/check.test.ts` | Change | Records for three tests, listed under Build |
| `test/adopted.test.ts` | Change | A record for one test, listed under Build |
| `test/hooks.test.ts` | Change | A record for one test, listed under Build |

The changeset is not in the table, which is at its cap, and is still added: `.changeset/approve-refuses.md`, a minor, with the text under Build.

## Reuses
- `scripts/cli.ts` `spawnSync`: how one script starts `check.ts` with the same arguments and returns its exit code.
- `scripts/check.ts` `projectRoot`: undefined for a file that is not under a `docs/` folder.
- `scripts/drift.ts` `STATUS`: the lines that `approve` can write over.
- Precedent: SPEC-07-2-tp-parent-in-approve.md, which added a refusal to the same branch.
- Built by earlier specs: `approvalRefusal(doc, root, text)`, which gives the text of the refusal or `undefined`, and `reviewed(root, doc)` of test/reviewed.ts, which writes a record with no gap for the text that `doc`, relative to the root, holds now (SPEC-18-17); `reviewCommand(doc, root, reader)` of scripts/review-doc.ts (SPEC-18-8, SPEC-18-9); `readRecord(root, doc)` of src/review/index.ts (SPEC-18-6).

## Tests first
EX-3, EX-17, EX-23, EX-29, as the cases below in `test/approve-command.test.ts`, written before the code, each under a comment `// covers: chain/FRD-18/EX-n` with the id it names. Before the build cases 1 to 5 and 8 fail, because `approve` asks for no review, takes a file outside `docs/`, and `drift.ts` ignores `--date`; cases 6 and 7 pass and must stay so. No test may start the real `claude`, which is paid: `reviewCommand` gets a stand-in, and no case runs the command `review-doc`.

## Test cases
T(status) is the text `# T`, `Status: <status>`, `## Summary`, `s`, with a blank line between each; OK is `Approved (2026-12-20)`. PROJECT is a temporary folder with ".scriptorium/config.json" `{"format":5,"reviewModel":"m"}` and, each T(OK), "docs/PRODUCT.md", "docs/tp/TP.md", PRD "docs/a/PRD.md", "docs/a/tp/TP-01-x.md" and FRD "docs/a/frd/FRD-01-x.md". SPEC is "docs/a/specs/SPEC-01-1-x.md": `# S`, `Status: Draft`, `Rests on: ../tp/TP-01-x.md`, and a `## Done when` section with one command, with a blank line between each. Commands run as a process, `process.execPath` with the script, in PROJECT. "Refused" means exit code 1, an empty stderr, the file unchanged, and a stdout of exactly `FAIL <document>: <text>` and a line end. NO is `no review of this version: run review-doc`.

1. EX-17, at `{"format":1}`. PRD is T(Draft) with a line `R-A-1 a.`, reviewed, and then the line is `R-A-1 b.`: `check.ts approve docs/a/PRD.md`, and the same with `drift.ts` and with `cli.ts`, are each refused with NO.
2. EX-17, what `approve` does not take, each with `check.ts` and with its path from the root as `<document>`: "README.md", T(Draft): `approve is for documents under docs/: move it there first`. "docs/a/s.md", T(`Superseded by x.md (2026-12-20)`), and "docs/adr/ADR-001-x.md", with `Proposed` under `## Status`: `no Status line`. "docs/requests/REQ-6-x.md", T(Draft): `the owner accepts a request on its Status line; approve is for chain documents`.
3. EX-17, names. PRD is T(Draft), no record. With its full path, started in another folder: `<document>` is `docs/a/PRD.md`. Only where the path opens (`existsSync`), "DOCS/A/prd.md" with each of the three scripts: the same line; and with the configuration `{"format":9}` and the full path in that case, started in another folder, stdout holds `this project uses format 9`.
4. EX-3. FRD is T(Draft) with the row `| EX-1 | a |`. A stand-in passed to `reviewCommand` writes FRD in the project with `| EX-1 | b |` and answers `RESULT: OK`: code 0, the `content` of the record is the `fingerprint` of the first text, and `check.ts approve` is refused with NO.
5. EX-3, an edit while the done command runs. The command of SPEC is `bun edit.ts`, a script that adds a line `More.` to SPEC and sets `process.exitCode = 1`; SPEC is reviewed: refused with NO, and SPEC is its first text with `More.`, still a draft. The function `approve(<PRD>, root, "2026-12-21", "other")` throws NO and leaves the file unchanged; with the text of the file, and with no fourth argument, it approves.
6. EX-23. In PROJECT, after `git init`: ".gitignore" with `node_modules/`, "node_modules/left/index.js" with `export const left = 1;`, "use.ts", which imports `left` from `left`, and SPEC with the command `bun use.ts && bun test ./test/new.test.ts`. `reviewCommand` with a stand-in that answers `RESULT: OK`: code 0; the copy has no "node_modules"; its ".review-doc/done.txt" and the `done` of the record both hold `new.test.ts` and not `left`. Do not compare the two: the record masks the home folder. Then `check.ts approve <SPEC> . --date 2026-12-24` exits 0, prints `PASS approve docs/a/specs/SPEC-01-1-x.md`, and line 3 of SPEC is `Status: Approved (2026-12-24)`.
7. EX-29, at `{"format":1,"reviewModel":"m"}`. "docs/a/specs/SPEC-01-x.md" is T(Draft) with two tasks, each with the line ``- **Done when:** `bun ran.ts` ``, a script that writes "ran.txt". `reviewCommand` with the stand-in gives code 0 and a record with no `done`; `check.ts approve` exits 0; there is no "ran.txt".
8. EX-17, `drift.ts` passes everything on. PRD is T(Draft), reviewed; "pre.ts" adds `x` to "pre.txt". `bun --preload ./pre.ts <drift.ts> approve docs/a/PRD.md . --date 2026-12-19` exits 0 and prints `PASS approve docs/a/PRD.md`, line 3 of PRD is `Status: Approved (2026-12-19)`, and "pre.txt" is `xx`: the second process was given the preload too. Before that, without `--preload`, `--date x`, and `drift.ts approve` with no document, give exit code 2.

## Build
```ts
export function approve(docPath: string, root: string, date: string, checked?: string): void; // scripts/drift.ts; checked: the text that was checked, given only by check.ts
```
1. `check.ts`: where SPEC-18-9 takes the spelling on disk of the document of `review-doc`, before `project` is computed, do the same for `approve`, not for `clear`. The `PASS` line still prints the path as it was typed.
2. The `approve` branch, in this order: the usage checks and the refusal of a request, as today; `projectRoot` gives nothing for the document: the text of case 2; read the document once; no line that `STATUS` of `scripts/drift.ts` matches: `no Status line`; `approvalRefusal` of that text; `approve` with that text as its fourth argument. Import that `STATUS` under another name: `check.ts` has its own, which also takes a superseded document. Load `./review-doc.ts` with a dynamic `import` inside the branch, since it imports `check.ts`. Take out the refusal of a parent request that is not accepted: `approvalRefusal` gives it, after the review. A path that does not exist still ends in `FAIL`, exit code 1.
3. In the `FAIL` line of `approve`, not of `clear`, the document is relative to the project root, with forward slashes; when `projectRoot` gives nothing, it is the path as it was typed, with forward slashes. So a `docs/` folder that is a link to a folder of another name gets the first text of case 2: `review-doc` follows no link either. Put no `[format N]` tag in it: a tag would make the refusal a warning under an older pin (D-75).
4. The function `approve` throws NO, before it writes, when `checked` is given and the file no longer holds it. Its other callers, tests that prepare a chain, need nothing. Put no refusal in it.
5. `drift.ts approve`, after its own usage check: `Bun.spawnSync` with `process.execPath`, `process.execArgv`, the path of `check.ts` beside it and every argument, `stdio` inherited as in `cli.ts`; exit with its exit code. `clear`, `rewrite-records` and `backfill-blocked-by` stay as they are, and so does `scripts/cli.ts`.
6. The tests that approve by a command: import `reviewed` from `./reviewed.ts` and call it on the document just before the command, changing nothing else in them. "test/check.test.ts": "approve, drift, status and clear work end to end from the command line", for `docs/PRODUCT.md` and `docs/inbox/PRD.md`; and the tests of FRD-07 "EX-7: approve on a TP resting on an accepted request" and "EX-8: approve on a TP resting on a request that is still Open", for `docs/inbox/tp/TP-01-a.md`. "test/adopted.test.ts": "EX-1: approve run from another folder", for `docs/adopted/PRD.md`, after it is set to Draft. "test/hooks.test.ts": "pre-commit --all fails a document edited after approval", for `docs/PRODUCT.md`.
7. Only if SPEC-01-1 was built first: point 5 replaces what it did with `--date` in `drift.ts`, and its tests of EX-33 and EX-34 need a `docs/PRODUCT.md` that is approved and a record of the PRD they approve.

The changeset, after its header:
```text
`approve`, through `check.ts`, `drift.ts` or `scriptorium`, now refuses a document whose version no review found free of gaps, unless its content is the one that was last approved, one that rests on or quotes a document not approved as it is now, and, from format 2, a spec whose done command passes before the work. The first two hold in every project, whatever its format. Set `reviewModel` before you update: ask the owner which model reviews the documents (`claude-sonnet-5-6` is recommended) and write it in `.scriptorium/config.json` as `"reviewModel": "<model>"`, keeping the other keys. Where the edit gate refuses that file, change it through an accepted request with the line `Short path: .scriptorium/config.json`. Then run `check.ts review-doc <document>` before you approve.
```
Leave `bun test test/approval-refusal.test.ts test/review-command.test.ts test/review-doc-command.test.ts`, `bun run typecheck` and `bun run format:check` passing.

## Done when
`bun test test/approve-command.test.ts --timeout 120000 && bun test test/check.test.ts test/adopted.test.ts test/hooks.test.ts test/drift.test.ts test/cli.test.ts test/mutation.test.ts test/borders.test.ts --timeout 120000`

## Out of scope
What each refusal says and when (SPEC-18-17). The skills (SPEC-18-13 to SPEC-18-16). The release: this goes out in a version after the one that brings `review-doc` and the skills (D-77), which the lead sees to.

## Open questions
None.
