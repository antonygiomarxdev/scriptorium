# SPEC-18-3: The review record is written, read back and masked

Status: Approved (2026-12-24)
Approval: content WQfxOa26fVhK; rests on ../tp/TP-18-reviewed-before-approval.md 9u3dxUzxUhXi
Rests on: ../tp/TP-18-reviewed-before-approval.md
Blocked by: none

## Summary

`src/review/record.ts` writes and reads the review record of a document, `docs/reviews/<path under docs>.json`, with the home folder masked. `scripts/pre-commit.ts` reads git's file names unquoted, so that a record, or any document, in a folder with an accent is committed without a changeset. First file of `src/review`; step B-3 of TP-18.

Last change: 2026-12-23, who adds the other `MAP` entry said

One spec is one agent run: at most 80 lines, 3 files and one done command. Too big: split it into another spec, never add context. A spec decides nothing new.

## Rows
Quoted from: ../frd/FRD-18-reviewed-before-approval.md

| EX-8 | RULE-1 | boundary | The home folder is `C:\Users\ana`, and the reader's gaps name `C:\Users\ana\app\a.md`, `C:/Users/ana/app/b.md`, `C:\\Users\\ana\\app\\c.md`, `c:\users\ana\app\d.md`, `C:\Users\anabel\e.md` and `/c/Users/ana/h.md`; then it is `/root`, and they name `src/root/index.ts`; then it is `/home/ana`, a link to `/data/home/ana`, and they name `/home/ana/f.md` and `/data/home/ana/g.md` | `review-doc` runs each time | the record names them as `<home>\app\a.md`, `<home>/app/b.md`, `<home>\\app\\c.md`, `<home>\app\d.md`, `<home>bel\e.md`, `<home>/h.md`, `src<home>/index.ts`, `<home>/f.md` and `<home>/g.md` |
| EX-30 | RULE-1 | boundary | A project at format 2 that uses Changesets, and a draft FRD that passes its checks, with a review record whose gap quotes a phrase that the docs lint refuses | the FRD and its record are committed with no changeset | the pre-commit check lets the commit through, and the docs lint reports nothing about the record |

## Files
| Path | Create or change | Holds |
|---|---|---|
| `src/review/record.ts` | Create | `ReviewRecord`, `recordPath`, `mask`, `writeRecord`, `readRecord` (EX-8) |
| `scripts/pre-commit.ts` | Change | Every git call passes `-c core.quotepath=off` (EX-30) |
| `scripts/mutation.ts` | Change | The `MAP` line `"src/review/record.ts": ["test/review-record.test.ts"]`, after the last `scripts/` line |
| `test/review-record.test.ts` | Create | The cases under Test cases (EX-8, EX-30) |

The changeset is not in the table, which is at its cap, and is still added: `.changeset/pre-commit-any-name.md`, a patch: the pre-commit check reads documents in a folder with an accent as documents, so it checks them and asks for no changeset or spec.

## Reuses
- `scripts/pre-commit.ts` `changesetRule`: already lets a path under docs/ through; it only needs the name without git's quotes.
- `scripts/lint-docs.ts` `lintDocs`, `loadPhrases`: the docs lint, called by the test of EX-30.
- `examples/larder/docs/pickups/frd/FRD-02-cancel-a-booking.md` `Draft`: a draft FRD that passes its checks, in a chain that passes `status`.
- Precedent: SPEC-16-1-format-wait-check.md, a new file with its line in the `MAP`.

## Tests first
EX-8, EX-30, as the cases below in `test/review-record.test.ts`, written before the code, tagged `// covers: chain/FRD-18/EX-8` and `// covers: chain/FRD-18/EX-30`. The file fails before the build because `src/review/record.ts` does not exist; EX-30 with the accent also fails on its own, since today pre-commit blocks that commit.

## Test cases
1. EX-8, first home: `home` is `["C:\\Users\\ana"]` (a TypeScript literal). Write a record in a temporary folder with `writeRecord`: `answer` holds the six paths of the row, one per line, and `done` holds the first. `readRecord` gives the six masked paths of the row, in order, and `done` masked too. In the literals, each backslash of the row is written twice.
2. EX-8, other homes, with `mask`: `src/root/index.ts` with `["/root"]` is `src<home>/index.ts`. `/home/ana/f.md /data/home/ana/g.md` is `<home>/f.md <home>/g.md` with `["/home/ana", "/data/home/ana"]` and with the two the other way round.
3. EX-8, hard inputs of `mask`: `/C/USERS/ANA/x $&` with `["C:/Users/ana"]` is `<home>/x $&`. `C:\Users\ana.b\x C:\Users\anaXb\x` with the home `C:\Users\ana.b\`, a dot in the name and a slash at the end, is `<home>\x C:\Users\anaXb\x`. `a/b` with `[""]` stays `a/b`.
4. EX-8, the file: `recordPath("docs/chain/frd/FRD-18-x.md")` is `docs/reviews/chain/frd/FRD-18-x.json`, and of `docs/PRODUCT.md` it is `docs/reviews/PRODUCT.json`. A record with content `abc`, gaps 1, answer `1. MUST x`, model `m`, date `2026-12-24`, done `""` and inARow 1 gives exactly these lines, two spaces of indent, and a final newline: `{`, `"content": "abc",`, `"gaps": 1,`, `"answer": "1. MUST x",`, `"model": "m",`, `"date": "2026-12-24",`, `"done": "",`, `"inARow": 1`, `}`. Without `done` the file has no `done` key, and a second write replaces the first.
5. EX-8, no record: `readRecord` is `undefined` when there is no file, and when it holds `{`, `null`, `[]`, `{"content":"abc"}`, a record with `gaps` as the text `"1"`, or one with `done` as the number 3.
6. EX-30, once in the slice folder `pickups` and once in `café`: copy the folder `examples/larder` whole into a temporary folder with `cpSync`, rename `docs/pickups` to the slice folder, write `.changeset/config.json` with `{}` and `.scriptorium/config.json` with `{"format":2}`, `git init`, add all and commit (with `-c user.name=t -c user.email=t@example.com -c commit.gpgsign=false`). In FRD-02 of the slice change `One question is open:` to `One question is still open:`. Keep the result of `lintDocs(root, loadPhrases())`; the renamed folder leaves a dead link in it. Write the record of that FRD with the answer `1. MUST Summary: `, then `loadPhrases()[0]`, a phrase the docs lint refuses, and add all. Then `scripts/pre-commit.ts`, run as a process in that folder, exits 0 and prints `Scriptorium: 1 documents pass`, and `lintDocs` gives the same result as before the record.

## Build
```ts
// src/review/record.ts
export type ReviewRecord = { content: string; gaps: number; answer: string; model: string; date: string; done?: string; inARow: number };
export function recordPath(doc: string): string; // doc relative to the project root, with forward slashes
export function mask(text: string, home: string[]): string;
export function writeRecord(root: string, doc: string, record: ReviewRecord, home: string[]): void;
export function readRecord(root: string, doc: string): ReviewRecord | undefined;
```
1. Import only from `node:`; `src/` may take nothing from `scripts/` but `format.ts` and `paths.ts`. No branch on the operating system.
2. `recordPath`: a leading `docs/` becomes `docs/reviews/`, a final `.md` goes, `.json` is added.
3. `mask`: the forms are each path of `home` and, for one that starts with a drive letter, a colon and a slash of either kind, also the Git Bash form: `/`, the letter, and what follows the colon. Drop slashes at the end of a form that has a name before them, and drop an empty form. Longest form first, replace every appearance with `<home>`: split the form at `/[\\/]+/`, escape each part for a regular expression, join the parts with `[\\/]+`, and use the flags `gi`. Ask nothing of the characters before or after: `anabel` becomes `<home>bel`, and masking too much is accepted.
4. `writeRecord` masks `answer` and `done`, makes the folders, and writes `JSON.stringify(<the fields in the order of the type>, null, 2) + "\n"`. No value is a list: `format:check` fails on a missing final newline and on a short list spread over lines.
5. `readRecord`: a file that is missing, is not JSON or lacks a field of the right type counts as no record. `gaps` and `inARow` are whole numbers from 0 up; `done` may be left out.
6. `pre-commit.ts`: the helper `sh` is only ever called with git. Replace it with `const git = (args: string[], cwd?: string)`, which runs `["git", "-c", "core.quotepath=off", ...args]` and returns the trimmed output as `sh` does, and change its six calls. Change nothing else there.

Do not add `reviews` to `RESERVED` in `scripts/kinds.ts`: a project may have a slice of that name. Leave `bun run typecheck` and `bun run format:check` passing.

## Done when
`bun test test/review-record.test.ts --timeout 120000 && bun test test/hooks.test.ts test/mutation.test.ts test/borders.test.ts --timeout 120000`

## Out of scope
Counting the reviews in a row and printing the answer (step B-5, with the door `src/review/index.ts`). Refusing an approval from a record (step B-11). The `MAP` entry of `scripts/pre-commit.ts`, to which the spec of step B-6 adds `test/review-record.test.ts`.

## Open questions
None.
