# SPEC-18-8: The facts of a review are collected from the project

Status: Approved (2026-12-24)
Approval: content SeH_UiIR7DKS; rests on ../tp/TP-18-reviewed-before-approval.md 9u3dxUzxUhXi
Rests on: ../tp/TP-18-reviewed-before-approval.md
Blocked by: SPEC-18-2, SPEC-18-6, SPEC-18-7

## Summary

A new `scripts/review-doc.ts` with `reviewCommand`: it refuses a document that needs no review, collects the last approved version, the documents it rests on, the files and the model, and calls `reviewDoc`. No command calls it yet, and it does not run a spec's done command: SPEC-18-9 adds both. Second of the three specs of step B-6 of TP-18.

Last change: 2026-12-24, the heading of the Rows section is found in any case of letters; before that 2026-12-23, first draft

One spec is one agent run: at most 80 lines, 3 files and one done command. Too big: split it into another spec, never add context. A spec decides nothing new.

## Rows
Quoted from: ../frd/FRD-18-reviewed-before-approval.md

| EX-5 | RULE-1 | negative | The project configuration has no key `reviewModel` | `review-doc` runs on a draft FRD | it exits 1 with "reviewModel is not set in the project configuration", and no reader starts |
| EX-6 | RULE-1 | negative | A request, REQ-6 | `review-doc` runs on it | it exits 1 with "review-doc is for the documents approve takes", and no reader starts |
| EX-7 | RULE-1 | boundary | A new source file not yet committed, an ignored file `.env`, and a record of an earlier review | `review-doc` runs, and the reader deletes a file of its copy | the copy held the source file and neither `.env` nor the record, it is gone when the command ends, and the record is the only file of the project that changed |
| EX-9 | RULE-2 | positive | An FRD whose approval is committed, then set to Draft with only its row EX-3 changed | `review-doc` runs | the reader is given the last approved version and told to judge only what differs from it |
| EX-10 | RULE-2 | boundary | An FRD that was approved and then edited, and the approved version was never committed | `review-doc` runs | the reader is told to judge the whole document |
| EX-11 | RULE-2 | negative | An approved FRD, not edited since | `review-doc` runs | it exits 1 with "nothing changed since the last approval", and no reader starts |

## Files
| Path | Create or change | Holds |
|---|---|---|
| `scripts/review-doc.ts` | Create | `reviewCommand` (EX-5, EX-6, EX-7, EX-9, EX-10, EX-11) |
| `scripts/mutation.ts` | Change | The `MAP` line `"scripts/review-doc.ts": ["test/review-command.test.ts"]`, before the `scripts/rework.ts` line |
| `.changeset/review-command.md` | Create | An empty changeset, the two lines `---` and `---`: nobody notices this step |
| `test/review-command.test.ts` | Create | The cases under Test cases (EX-5, EX-6, EX-7, EX-9, EX-10, EX-11) |

## Reuses
- `scripts/check.ts` `chainStatus`: the documents of a project, each with its `parent` and `also`.
- `scripts/drift.ts` `fingerprint`: whether two texts have the same content.
- `scripts/kinds.ts` `kindOf`: the kind of a document, from its path under docs/.
- `scripts/paths.ts` `fromDoc`: a path written in a document, resolved from that document.
- `scripts/check.ts` `checkSpec`: holds the pattern of the `Quoted from:` line, repeated here as it is.
- Precedent: SPEC-16-1-format-wait-check.md, a new script with its line in the `MAP`.
- Built by earlier specs: `lastApproved(doc)` of scripts/history.ts, `projectFiles(root)` of scripts/testfiles.ts, `STATUS` and `today()` of scripts/drift.ts (SPEC-18-2); `reviewDoc(facts, reader)` and the types `Facts` and `Reader` of src/review/index.ts, `reviewModel(root)` of scripts/format.ts (SPEC-18-6); `sameNumber(specPath, folder)` of scripts/check.ts (SPEC-18-7).

## Tests first
EX-5, EX-6, EX-7, EX-9, EX-10, EX-11, as the cases below in `test/review-command.test.ts`, written before the code, each under a comment `// covers: chain/FRD-18/EX-n` with the id it names. The file fails before the build because `scripts/review-doc.ts` does not exist. Every test passes a stand-in; none passes `claudeReader`, which is paid.

## Test cases
PROJECT is a temporary folder with ".scriptorium/config.json" `{"format":5,"reviewModel":"m"}`; "docs/PRODUCT.md", "docs/tp/TP.md", "docs/a/PRD.md" and "docs/a/tp/TP-01-x.md", each a heading and `Status: Approved (2026-12-20)`; and FRD, "docs/a/frd/FRD-01-x.md": `# FRD-01: x`, `Status: Draft`, `## Rules` and `| EX-3 | a |`, with blank lines between. The stand-in notes every file and text of the copy and answers `RESULT: OK`. The call is `reviewCommand(join(root, <document>), root, standIn)`: an absolute path, as `cli.ts` passes. ASK is the first line of ".review-doc/ask.md". "Refused" means code 1, exactly the one line given, and a stand-in that did not run. Run git with `-c user.name=t -c user.email=t@example.com -c commit.gpgsign=false`.

1. EX-5. The configuration is `{"format":5}`: FRD is refused with `reviewModel is not set in the project configuration`.
2. EX-6. Refused with `review-doc is for the documents approve takes`: "docs/requests/REQ-6-x.md" with `Status: Accepted`; "docs/requests/REQ-7-x.md" with `Status: Draft`; "docs/adr/ADR-001-x.md" with `## Status` and `Proposed`; "docs/a/ux/UX-01-x.md" with `Status: Superseded by x.md (2026-12-20)`; "README.md" with `Status: Draft`; the folder "docs/a/frd". But "docs/notes/n.md" with `Status: Draft` gives code 0, and ASK holds `It rests on no other document.`
3. EX-7. PROJECT with ".gitignore" (`.env`), "src/a.ts" and "docs/café/n.md", all committed. Then write "src/new.ts", ".env" and the record "docs/reviews/a/frd/FRD-01-x.json" with the text `old`. The stand-in also deletes "src/a.ts" of its copy. The copy held the committed files, "src/new.ts" and ".review-doc/ask.md", and nothing else; it is gone afterwards. Outside ".git" the project has the same files with the same texts, except the text of the record.
4. EX-11. Approve FRD with the function `approve` of `scripts/drift.ts` and commit: refused with `nothing changed since the last approval`. The same after its Status line is set to Draft, its Approval line removed and a `Links: y` line added to its header.
5. EX-9. Approve FRD, commit, then set it to Draft with `| EX-3 | b |`: ".review-doc/approved.md" is the committed text, and the second line of "ask.md" starts with `The last approved version of this document is in .review-doc/approved.md. Judge only what differs from it`.
6. EX-10. No repository; approve FRD, then add a line `More.`: code 0, no ".review-doc/approved.md", and "ask.md" does not name it.
7. EX-7, the documents in ASK, between `It rests on ` and `. The files`. FRD: `docs/a/PRD.md`. "docs/a/tp/TP-02-y.md", a draft with `Rests on: ../frd/FRD-09-no.md`, which does not exist: `docs/tp/TP.md`. "docs/a/specs/SPEC-01-1-x.md", a draft that names `../tp/TP-01-x.md` on its Rests on line and `../frd/FRD-01-x.md` on the `Quoted from:` line of its Rows: `docs/a/tp/TP-01-x.md, docs/a/frd/FRD-01-x.md`. The same with the FRD on both lines: `docs/a/frd/FRD-01-x.md`. "docs/a/specs/SPEC-01-old.md", only `Status: Draft`: `docs/a/frd/FRD-01-x.md, docs/a/tp/TP-01-x.md`. "docs/a/specs/SPEC-05-1-x.md", the same text: `no other document`. Use `{"format":1,"reviewModel":"m"}` here, so that the case still holds after SPEC-18-9.
8. EX-7, names. With the path "DOCS/A/FRD/frd-01-X.md", only where it opens (`existsSync`): ASK starts with `You did not write docs/a/frd/FRD-01-x.md. `, it names `docs/a/PRD.md`, and the record is "docs/reviews/a/frd/FRD-01-x.json". With the working folder at PROJECT/docs (set it back in a `finally`), the document "a/frd/FRD-01-x.md" and the root "..": ASK starts the same way.
9. EX-7, git fails. PROJECT with a file ".git" that holds `gitdir: nowhere`: code 1, one line that starts with `fatal:`, no reader, and no "docs/reviews" folder.

## Build
```ts
export async function reviewCommand(doc: string, root: string, reader: Reader): Promise<{ code: 0 | 1; lines: string[] }>;
```
1. Resolve `root` and `doc` from the working folder, then take the spelling on disk (`realpathSync.native`) of each that exists, before any lookup: on Windows a path in another case opens the file but matches no document. Every name given to `reviewDoc` is relative to that root, with forward slashes, and goes through the same function.
2. Refuse, in this order: a path that is not a file under `docs/` of the root, is of kind `REQUEST`, or has no line that `STATUS` of `scripts/drift.ts` matches (`check.ts` has another `STATUS`, which also takes a superseded document); a document whose `lastApproved` has the same `fingerprint` as the file; no `reviewModel`.
3. `restsOn`: `parent`, then `also`, of the document in `chainStatus`, never `parents()`; for a `SPEC` with no parent there, `sameNumber` with `"frd"`, then with `"tp"`; then, for a `SPEC`, the path on the `Quoted from:` line of its Rows section, whose heading matches `/^## .*Rows/im`, in any case of letters, as `checkSpec` finds it. Only those that exist, each once, in that order.
4. `files` is `projectFiles(root)`, called last. When it throws, return code 1 with git's message, the `stderr` of the error, trimmed, or else its `message`, as the one line.
5. The other facts: `approved` is what `lastApproved` gave, `date` is `today()`, `fingerprint` is the one of `scripts/drift.ts`, and `home` is `homedir()` and `realpathSync.native(homedir())`, the first alone when that folder does not exist.

Import only from the door of `src/review`. Print nothing and never call `process.exit`. No branch on the operating system. Leave `bun run typecheck` and `bun run format:check` passing.

## Done when
`bun test test/review-command.test.ts --timeout 120000 && bun test test/mutation.test.ts test/borders.test.ts test/no-system-branches.test.ts --timeout 120000`

## Out of scope
The done command of a spec and `check.ts review-doc` (SPEC-18-9). `approvalRefusal` (step B-11).

## Open questions
None.
