# SPEC-03-13: A single-document check reads its document's pin

Status: Approved (2026-12-16)
Approval: content 5F9OfQSeXYU-; rows ../frd/FRD-03-formats-migrate-cli.md FR-CHAIN-03-1=ifV7_ImWcOQt,FR-CHAIN-03-2=5EuGrYhQQ5c2,FR-CHAIN-03-3=OvzDQyLUW15y,FR-CHAIN-03-13=7d7ZQCjHW0Pr,RULE-1=hegoLqz6qWnt,EX-27=63LA5D1aQZt8,EX-28=G4ug45HdgVLX
Rests on: ../frd/FRD-03-formats-migrate-cli.md
Fix of: REQ-49
Blocked by: none

## Summary

A fix: the check script's single-document commands (spec, tp, summary, ux, prd, frd, and the failures of excerpt and done) read the format pin of the folder they start from. After this spec, every command reads the pin of the project that holds the document it is given; status, drift, trace and migrate keep reading the root they are given. It also turns the adopted-project test, chain FRD-09 EX-1, green again.

Last change: 2026-12-16, Holds cites the test that holds each clause and Done when adds --timeout 120000 (REQ-50)

One spec is one agent run: at most 80 lines, 3 files and one done command. Too big: split it into another spec, never add context. A spec decides nothing new.

## Rows

| EX-27 | RULE-1 | positive | A project pinned to format 2 has a spec with no Reuses section, and the check script starts from a folder pinned to format 5 | the spec check runs on that spec | it passes and prints a "WARN (format 3):" line for the missing Reuses section |
| EX-28 | RULE-1 | negative | A project pinned to format 3 has the same spec, and the check script starts from a folder with no .scriptorium folder | the spec check runs on that spec | it fails with "no Reuses section" |

## Files
| Path | Create or change | Holds |
|---|---|---|
| `scripts/check.ts` | Change | One `project` value in the command-line block; `finish`, the unknown-pin check and the spec command read it instead of ".". The `tp` path through `finish` is held by FRD-09 EX-1 in `test/adopted.test.ts`, the unknown pin through the command-line tool by FRD-03 EX-24 in `test/cli.test.ts`, and the spec command's own pin and the `migrate` entry by the REQ-50 tests in `test/check.test.ts` (EX-27, EX-28) |
| `test/check.test.ts` | Change | EX-27 and EX-28, each running `bun scripts/check.ts spec <path>` as a child process from another folder; and the REQ-50 tests: the spec command runs the spec's own project pin, reports an unknown pin of the document's project, and `migrate` reports an unknown pin of the root it is given (EX-27, EX-28) |
| `.changeset/pin-of-checked-project.md` | Create | A patch changeset: a check reads the pin of the project that holds the document |

## Reuses
- `scripts/check.ts` `projectRoot`: the folder above the last docs/ of a path, already used by summary and approve.
- `scripts/format.ts` `readFormat` and `pinProblem`: the pin and the unknown-pin message.
- `test/check.test.ts` `SPEC` and `specAt`: a spec that passes, and a project on disk; `specAt` takes the base folder.

## Tests first
EX-27, EX-28, written before the code, without it in view. Each builds a project with `specAt`, writes its `.scriptorium/config.json`, removes the Reuses section from the spec text, and runs the spec check from a second temporary folder: for EX-27 one holding `.scriptorium/config.json` with `{"format":5}`, for EX-28 one with no `.scriptorium` folder. Both fail before the fix: EX-27 fails on the Reuses rule, EX-28 passes with a warning.

## Build
In `scripts/check.ts`, in the `if (import.meta.main)` block, right after `usage`, add:
```ts
  // the project whose pin applies: the root given to status, drift, trace and migrate; else the project holding the document (FR-CHAIN-03-1)
  const project = ["status", "drift", "trace", "migrate"].includes(kind ?? "") ? (a && !a.startsWith("--") ? a : ".") : ((a && projectRoot(a)) ?? ".");
```
Then:
1. In `finish`, `pin = readFormat(".")` becomes `pin = readFormat(project)`.
2. At line 790, `pinProblem([...].includes(kind) ? ... : ".")` becomes `pinProblem(project)`.
3. At line 957, both `readFormat(".")` become `readFormat(project)`.
Change nothing else. A path with no docs/ folder in it keeps reading ".", as today.

## Done when
`bun test test/check.test.ts test/adopted.test.ts --timeout 120000`

## Out of scope
The command-line tool, which already starts the script from the document's project (EX-24). The edit and stop hooks, which find the project their own way.

## Open questions
None.
