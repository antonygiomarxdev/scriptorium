# SPEC-18-6: One review runs from its facts and a reader

Status: Approved (2026-12-24)
Approval: content yMLzwsOvpO_M; rests on ../tp/TP-18-reviewed-before-approval.md 9u3dxUzxUhXi
Rests on: ../tp/TP-18-reviewed-before-approval.md
Blocked by: SPEC-18-3, SPEC-18-5

## Summary

`src/review/index.ts`, the door of the review, gets `reviewDoc`: it makes the copy, asks the reader, reads the answer, writes the record and returns the lines to print and the exit code. `scripts/format.ts` reads the key `reviewModel`. No command calls them yet. Step B-5 of TP-18.

Last change: 2026-12-23, first draft

## Rows
Quoted from: ../frd/FRD-18-reviewed-before-approval.md

| EX-1 | RULE-1 | positive | A draft FRD, and a reader that answers "it can be built as it is" | `review-doc` runs on it on 2026-12-23 | it prints that answer and exits 0, and the record holds the answer, the FRD's fingerprint, the model, 2026-12-23 and a count of 0 |
| EX-2 | RULE-1 | positive | A draft FRD with no record, and a reader that lists 2 gaps | `review-doc` runs | it prints both gaps and exits 1, and the record holds both gaps and a count of 1 |
| EX-4 | RULE-1 | negative | A document with a record, and a reader that stops with an error, then one that answers "looks good" | `review-doc` runs each time | each time it exits 1 with "the reader gave no result: run review-doc again" and the record is unchanged |
| EX-12 | RULE-3 | positive | Two reviews in a row of a document listed a gap | a third review lists one | it also prints "3 reviews in a row list a gap: tell the owner that the document is probably too large or a decision is missing" |
| EX-13 | RULE-3 | boundary | Three reviews of a document: two listed a gap, the third none | a fourth review lists a gap | the count is 1 and no "tell the owner" line is printed |

## Files
| Path | Create or change | Holds |
|---|---|---|
| `src/review/index.ts` | Create | `Facts`, `reviewDoc`, and what the door passes on (EX-1, EX-2, EX-4, EX-12, EX-13) |
| `scripts/format.ts` | Change | `reviewModel` (EX-1) |
| `scripts/mutation.ts` | Change | The `MAP` line `"src/review/index.ts": ["test/review-door.test.ts"]`, before the `src/review/reader.ts` line, and `"test/review-door.test.ts"` added to the list of `"scripts/format.ts"` |
| `test/review-door.test.ts` | Create | The cases under Test cases (EX-1, EX-2, EX-4, EX-12, EX-13) |

The changeset is not in the table, which is at its cap, and is still added: `.changeset/review-door.md`, an empty one, the two lines `---` and `---`: nobody notices this step.

## Reuses
- `scripts/format.ts` `legacyAdrsThrough`: the shape of a function that reads one key of the configuration.
- Precedent: SPEC-16-1-format-wait-check.md, a new file with its line in the `MAP`.
- Built by SPEC-18-3 in src/review/record.ts: `ReviewRecord`, `readRecord(root, doc)`, and `writeRecord(root, doc, record, home)`, which masks the home folder and leaves out a `done` that is `undefined`.
- Built by SPEC-18-4 and SPEC-18-5 in src/review/reader.ts: `withCopy(root, files, use)`, `writeQuestion(copy, { doc, restsOn, approved, done })`, `Reader`, `claudeReader`, and `readAnswer(text)`, which gives `{ gaps, answer }` or `undefined`.

## Tests first
EX-1, EX-2, EX-4, EX-12, EX-13, as the cases below in `test/review-door.test.ts`, written before the code, each under a comment `// covers: chain/FRD-18/EX-n` with the id it names. The file fails before the build because `src/review/index.ts` does not exist. No test calls `claudeReader`: it starts a paid reader.

## Test cases
Each case makes a temporary folder that holds DOC, "docs/a/frd/FRD-01-x.md", with the text `# FRD-01: x` and a line end. The facts are that `root`, `doc` DOC, `files` `[DOC]`, `restsOn` `["docs/a/PRD.md"]`, `model` `m`, `date` `2026-12-23`, `home` `["C:/Users/ana"]` and `fingerprint` `(t) => "f:" + t`. A stand-in is an async function that notes the folder and the model it got and the texts in the copy, and returns `{ text }`. FINE is `it can be built as it is`; GAP is the two lines `1. MUST a` and `RESULT: GAPS 1`. The record is "docs/reviews/a/frd/FRD-01-x.json".

1. EX-1. FINE and `RESULT: OK`: `{ code: 0, lines: [FINE] }`. The JSON of the record equals `{ content: "f:# FRD-01: x\n", gaps: 0, answer: FINE, model: "m", date: "2026-12-23", inARow: 0 }`, with no `done` key. The stand-in ran once, with the model `m`. The module also exports `readRecord` and `claudeReader`, both functions.
2. EX-2. No record; `1. MUST a`, `2. MUST b`, `3. MINOR c`, `RESULT: GAPS 2`: code 1, and `lines` is one text, the first three lines. The record holds that answer, `gaps` 2 and `inARow` 1.
3. EX-4. After one review with GAP, each of these gives code 1 and leaves the bytes of the record as they were. NO is `the reader gave no result: run review-doc again`. `{ error: "Not logged in" }`: lines `[NO, "Not logged in"]`. `{ error: "" }`: `[NO]`. `{ text: "looks good" }`: `[NO, "looks good"]`.
4. EX-12. Four reviews with GAP: the lines are `["1. MUST a"]` twice, then `["1. MUST a", "3 reviews in a row list a gap: tell the owner that the document is probably too large or a decision is missing"]`, then the same with `4 reviews`.
5. EX-13. GAP, GAP, `RESULT: OK`, GAP: `inARow` in the record is 1, 2, 0, 1, and each review gives exactly one line.
6. EX-1, what is passed on. Facts with `approved` `OLD` and `done` `""`. The stand-in overwrites DOC with `z`, in the copy and in the project, and answers `1. MUST C:\Users\ana\x` and `RESULT: GAPS 1`. The printed line keeps the path; the record holds `1. MUST <home>\x`, `done` `""` and the `content` of case 1, taken before the reader started. The copy held exactly DOC and, in ".review-doc", "approved.md", "ask.md" and "done.txt". The first line of "ask.md" holds `You did not write docs/a/frd/FRD-01-x.md. ` and `It rests on docs/a/PRD.md. `. The copy is gone afterwards.
7. EX-4, `files` `[]`: code 1, the one line `docs/a/frd/FRD-01-x.md is not in the copy: git ignores it`, the stand-in did not run, and there is no "docs/reviews" folder.
8. EX-1, `reviewModel(root)`: `claude-sonnet-5-6` for `{"reviewModel":"claude-sonnet-5-6"}`. `undefined` with no configuration file and for the file texts `{"format":5}`, `{"reviewModel":""}`, `{"reviewModel":3}`, `{` and `null`.

## Build
```ts
// src/review/index.ts
export type Facts = { root: string; doc: string; files: string[]; restsOn: string[]; approved?: string; done?: string; model: string; date: string; home: string[]; fingerprint: (text: string) => string };
export async function reviewDoc(facts: Facts, reader: Reader): Promise<{ code: 0 | 1; lines: string[] }>;
export { claudeReader, type Reader } from "./reader.ts";
export { readRecord, type ReviewRecord } from "./record.ts";
// scripts/format.ts
export function reviewModel(root: string): string | undefined;
```
1. `reviewDoc` does all its work inside `withCopy`, in this order: stop when the document is not in the copy; take `fingerprint` of the document in the copy, never of the one in the project, which may be edited while the reader works; `writeQuestion`; call the reader once with the copy and the model; `readAnswer`; `readRecord`; `writeRecord`.
2. `{ error }`, or a text for which `readAnswer` gives `undefined`, is no answer: return as in cases 3 and 7 and write nothing; a text is printed unchanged after NO, so that a review that was paid for can be read.
3. `inARow` is 0 for no gap, else the one of the record before plus 1; no record, or one that cannot be read, counts as 0. From 3 up, add the line of case 4 with that number.
4. `code` is 0 for no gap and 1 otherwise. `lines` holds the answer unmasked: only the record is masked.
5. `reviewModel` reads the key of `CONFIG` as `legacyAdrsThrough` does, and never throws: anything but a text that is not empty counts as not set.

`src/` may import only `format.ts` and `paths.ts` from `scripts/`; this file needs neither. Print nothing and never call `process.exit`. No branch on the operating system. Leave `bun run typecheck` and `bun run format:check` passing.

## Done when
`bun test test/review-door.test.ts --timeout 120000 && bun test test/format.test.ts test/mutation.test.ts test/borders.test.ts --timeout 120000`

## Out of scope
Collecting the facts (SPEC-18-8), the done command and `check.ts review-doc` (SPEC-18-9), and the value of `reviewModel` in this repository (SPEC-18-10).

## Open questions
None.
