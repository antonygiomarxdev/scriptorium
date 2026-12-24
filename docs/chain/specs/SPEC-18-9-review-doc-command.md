# SPEC-18-9: check.ts review-doc works and runs the done command first

Status: Approved (2026-12-24)
Approval: content GpGTie-X7eku; rests on ../tp/TP-18-reviewed-before-approval.md 9u3dxUzxUhXi
Rests on: ../tp/TP-18-reviewed-before-approval.md
Blocked by: SPEC-18-1, SPEC-18-7, SPEC-18-8

## Summary

`reviewCommand` runs the done command of a spec that is not built before the reader starts, and refuses when it already passes. `check.ts review-doc <doc> [root]` calls it with the real reader, so the command is ready to use; `approve` stays as it is. Last of the three specs of step B-6 of TP-18.

Last change: 2026-12-23, first draft

One spec is one agent run: at most 80 lines, 3 files and one done command. Too big: split it into another spec, never add context. A spec decides nothing new.

## Rows
Quoted from: ../frd/FRD-18-reviewed-before-approval.md

| EX-5 | RULE-1 | negative | The project configuration has no key `reviewModel` | `review-doc` runs on a draft FRD | it exits 1 with "reviewModel is not set in the project configuration", and no reader starts |
| EX-6 | RULE-1 | negative | A request, REQ-6 | `review-doc` runs on it | it exits 1 with "review-doc is for the documents approve takes", and no reader starts |
| EX-11 | RULE-2 | negative | An approved FRD, not edited since | `review-doc` runs | it exits 1 with "nothing changed since the last approval", and no reader starts |
| EX-24 | RULE-6 | negative | A draft spec, never approved, that quotes no example and whose done command exits 0 | `review-doc` runs | it exits 1 with "the done command already passes: <command>", no reader starts and no record is written |
| EX-26 | RULE-6 | boundary | Three specs whose done command exits 0: a draft with "Stays green: the refactor changes no behavior" in its header, one approved without an Approval line with "Stays green: built before its first recorded approval", and a draft with "Stays green:" and no reason | `review-doc` runs on each | the first two are reviewed without running their command, and the third exits 1 with "the done command already passes: <command>" |
| EX-28 | RULE-6 | negative | A draft spec in a project at format 2, with two commands under Done when | `review-doc` runs | it exits 1 with "Done when must hold exactly one backticked command", and no reader starts |

## Files
| Path | Create or change | Holds |
|---|---|---|
| `scripts/review-doc.ts` | Create or change | SPEC-18-8 creates it; this run adds the done command to `reviewCommand` (EX-24, EX-26, EX-28) |
| `scripts/check.ts` | Change | The `review-doc` branch, its line in `USAGE` and in the comment at the top (EX-5, EX-6, EX-11, EX-24, EX-28) |
| `scripts/mutation.ts` | Change | `"test/review-doc-command.test.ts"` added to the lists of `"scripts/review-doc.ts"` and `"scripts/check.ts"` in the `MAP` |
| `test/review-doc-command.test.ts` | Create | The cases under Test cases (EX-5, EX-6, EX-11, EX-24, EX-26, EX-28) |

The changeset is not in the table, which is at its cap, and is still added: `.changeset/review-doc-command.md`, a minor: `check.ts review-doc <doc>` gives a document to a fresh reader, on the model that `reviewModel` names in `.scriptorium/config.json`, and writes its answer to `docs/reviews/`.

## Reuses
- `scripts/check.ts` `builtSpecIds`: how a graph is built to ask whether a spec is built; it reads fewer tests below format 6, so do not call it.
- `scripts/drift.ts` `headerLine`: a line above the first `## ` heading.
- `scripts/format.ts` `readFormat`: the format of the project, 1 when there is no configuration.
- `scripts/check.ts` `projectRoot`: the root of a document, as `approve` finds it.
- Precedent: SPEC-15-5-blockers-command.md, a new command of `check.ts`.
- Built by earlier specs: `quotesCovered(graph, node)` of scripts/graph.ts (SPEC-18-1), `doneCommand(text)` of scripts/check.ts (SPEC-18-7), `reviewCommand(doc, root, reader)` of scripts/review-doc.ts (SPEC-18-8), `claudeReader` of src/review/index.ts (SPEC-18-5, SPEC-18-6).

## Tests first
EX-5, EX-6, EX-11, EX-24, EX-26, EX-28, as the cases below in `test/review-doc-command.test.ts`, written before the code, each under a comment `// covers: chain/FRD-18/EX-n` with the id it names. Every case fails before the build. No test may start the real `claude`, which is paid: cases 1 to 5 pass a stand-in, and case 6 holds only refusals.

## Test cases
PROJECT is a temporary folder with ".scriptorium/config.json" `{"format":5,"reviewModel":"m"}`; "docs/PRODUCT.md", "docs/tp/TP.md", "docs/a/PRD.md" and "docs/a/tp/TP-01-x.md", each a heading and `Status: Approved (2026-12-20)`; the draft "docs/a/frd/FRD-01-x.md" with the row `| EX-3 | a |`; and "ran.ts", which writes `process.cwd()`, `process.env.TEMP` and `process.env.TMP`, joined with `|`, to "ran.txt", prints `out` to stdout and `err` to stderr, and sets `process.exitCode` to `Number(process.argv[2])`. SPEC is "docs/a/specs/SPEC-01-1-x.md": a heading, `Status: Draft`, `Rests on: ../tp/TP-01-x.md`, and a `## Done when` section with `` `bun ran.ts 0` `` unless a case says otherwise. In cases 1 to 5 call `reviewCommand(join(root, <document>), root, standIn)`; the stand-in notes the files and texts of the copy and answers `RESULT: OK`. "Refused" means code 1, exactly the one line given, and no reader. "Not run" means that there is no "ran.txt" in the project.

1. EX-24. SPEC is refused with `the done command already passes: bun ran.ts 0`; "ran.txt" exists, and there is no "docs/reviews" folder.
2. EX-24, the command fails. With `` `bun ran.ts 3` ``: code 0. "ran.txt" holds the real path of the project, then twice `realpathSync.native(tmpdir())`. ".review-doc/done.txt" of the copy and `done` of the record are both `out` and `err`, one per line; the second line of "ask.md" starts with `The done command of this spec was run`; the copy holds "ran.txt", since the command runs before the files are listed. With `` `exit 1` ``: code 0, "done.txt" exists and is empty, and `done` of the record is `""`. With `` `cat <` ``: code 0, and `done` of the record is not empty.
3. EX-24, built. SPEC also has a `## Rows` section with `Quoted from: ../frd/FRD-01-x.md` and the row `| EX-3 | a |`, and "src/b.test.ts" tags that row: build the word in two pieces, `"cov" + "ers: a/FRD-01/EX-3"`, or the scan of this repository reads it as a real tag. Approve SPEC with the function `approve` of `scripts/drift.ts`, commit (git with `-c user.name=t -c user.email=t@example.com -c commit.gpgsign=false`), set it to Draft and add a line `More.` under Done when: code 0, not run. Without "src/b.test.ts": refused as in case 1. Tagged but never approved: refused as in case 1.
4. EX-26. Code 0, not run, and no `done` in the record: with the header line `Stays green: the refactor changes no behavior`; with the status `Approved (2026-12-20)`, no Approval line and `Stays green: built before its first recorded approval`; and with `Stays green: x` and no command at all. Refused with `the done command already passes: exit 0`, the command being `` `exit 0` ``: with `Stays green:`, with `Stays green:` and two spaces, and with `Stays green: too late` below `## Done when`.
5. EX-28. At `{"format":2,"reviewModel":"m"}`, two commands under Done when, and none: refused with `Done when must hold exactly one backticked command`. At `{"format":1,"reviewModel":"m"}` and at `{"reviewModel":"m"}`, SPEC: code 0, not run. The FRD with a `## Done when` section that holds `` `bun ran.ts 0` ``, at format 5: code 0, not run.
6. As a process: `process.execPath`, the script, `review-doc` and the arguments, with an `env` that has no key that is PATH in upper or lower case, plus `PATH` set to `""`: without that key alone `claude` is still found on Windows. Started in PROJECT through `scripts/check.ts` and through `scripts/cli.ts`, stdout is the line and a line end, and the exit code is 1:
   - EX-24: SPEC with `` `exit 0` ``: `the done command already passes: exit 0`. Also through `check.ts` started in another folder whose configuration is `{"format":9}`, with the full path, and with that path in capitals where it opens (`existsSync`).
   - EX-6: "docs/requests/REQ-6-x.md" with `Status: Accepted`: `review-doc is for the documents approve takes`.
   - EX-28: SPEC with two commands: the line of case 5. EX-11: the FRD, approved with the function `approve`: `nothing changed since the last approval`. EX-5: the FRD as a draft, with the configuration `{"format":5}`: `reviewModel is not set in the project configuration`.
   - EX-6: a path that does not exist, and no path: exit code 2.

## Build
1. In `reviewCommand`, after the check of `reviewModel` and before `projectFiles`: the command must run when the document is of kind `SPEC`, `readFormat(root)` is 2 or more, it has no `Stays green:` header line with text after the colon, and it is not built. Built means that `lastApproved` found a version and `quotesCovered` is true for its node; a spec with no node in the graph is not built. Do not use `builtSpecs`: it asks for `Status: Approved`.
2. The graph is `buildGraph(root, testFiles(root))`, the wide list at every format, and the node is the one whose id is the document's name relative to the root.
3. When it must run: refuse when `doneCommand` gives `undefined`. Then run it as the `done` branch of `check.ts` does, with `Bun.$`, `{ raw: command }` and `.nothrow()`, plus `.cwd(root)`, `.quiet()` and `.env(...)`: `process.env` with `TEMP` and `TMP` set to `realpathSync.native(tmpdir())`, since a short Windows name would hide the home folder from the mask. Refuse on exit code 0. Else the fact `done` is its stdout followed by its stderr, also when empty. When Bun's shell cannot read the command, `Bun.$` throws in spite of `.nothrow()`: that counts as a command that failed, and `done` is the message of the error.
4. In `scripts/check.ts`, the `review-doc` branch loads `./review-doc.ts` and `../src/review/index.ts` with a dynamic `import` inside the branch, as the `migrate` branch does: `review-doc.ts` imports `check.ts`. It calls `reviewCommand` with `claudeReader`, prints each line and exits with the code. No argument is `usage()`; a path that does not exist ends as in `read`, with exit code 2.
5. The root is found as in `approve`: `projectRoot` of the document, else the second argument, else `.`. For this command only, take the spelling on disk of the document (`realpathSync.native`, when it exists) before `project` is computed, or the format is read from the wrong folder. `approve` gets this in step B-11.
6. Add `check.ts review-doc <doc> [root]` to `USAGE` and to the comment at the top of the file.

Do not change `approve`, `done` or `scripts/cli.ts`, which already passes an unknown command on. Leave `bun test test/review-command.test.ts`, `bun run typecheck` and `bun run format:check` passing.

## Done when
`bun test test/review-doc-command.test.ts --timeout 120000 && bun test test/check.test.ts test/cli.test.ts test/mutation.test.ts test/borders.test.ts --timeout 120000`

## Out of scope
The key `reviewModel` of this repository and the first real review (SPEC-18-10). The refusals of `approve` (step B-11) and the skills (steps B-8 to B-10).

## Open questions
None.
