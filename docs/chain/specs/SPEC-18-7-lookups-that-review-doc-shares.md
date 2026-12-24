# SPEC-18-7: The lookups of check.ts that review-doc shares

Status: Approved (2026-12-24)
Approval: content CETNlp1aval1; rests on ../tp/TP-18-reviewed-before-approval.md 9u3dxUzxUhXi
Rests on: ../tp/TP-18-reviewed-before-approval.md
Blocked by: SPEC-18-2, SPEC-18-3

## Summary

Two pieces of `scripts/check.ts` become exported functions, so that `review-doc` can use them: the one command of a spec's Done when, and the FRD or TP with the number of a spec. `approve` takes its default date from `today()`. No command prints anything new. First of the three specs of step B-6 of TP-18, which does not fit the caps of one.

Last change: 2026-12-23, first draft

One spec is one agent run: at most 80 lines, 3 files and one done command. Too big: split it into another spec, never add context. A spec decides nothing new.

## Rows

| B-6 | `check.ts review-doc` works; `approve` is as before | `scripts/review-doc.ts`, `scripts/check.ts`, `scripts/mutation.ts` | EX-5, EX-6, EX-7 (through `reviewCommand`), EX-9, EX-10, EX-11, EX-24, EX-26, EX-28 | B-1, B-2, B-5 |

## Files
| Path | Create or change | Holds |
|---|---|---|
| `scripts/check.ts` | Change | `doneCommand` and `sameNumber`, exported and used where their code was; `approve` dated with `today()` (B-6) |
| `scripts/mutation.ts` | Change | The `MAP` entries of case 3 (B-6) |
| `.changeset/check-shared.md` | Create | An empty changeset, the two lines `---` and `---`: nobody notices this step |
| `test/check-shared.test.ts` | Create | The cases under Test cases (B-6) |

## Reuses
- `scripts/check.ts` `specFails`: finds the FRD of a format 1 spec by its number; the lookup moves out of it.
- `scripts/check.ts` `section`: the body of a section, which the `done` branch already reads.
- `scripts/check.ts` `opt`: how `approve` reads its date.
- Precedent: SPEC-08-12-one-kind-rule.md, which moved a rule into one function that several callers use.
- Built by SPEC-18-2 in scripts/drift.ts: `today()`, the day as YYYY-MM-DD.

## Tests first
B-6, as the cases below in `test/check-shared.test.ts`, written before the code, each under the comment `// covers: chain/TP-18/B-6`. Import `scripts/check.ts` with `import * as`, so that a missing export fails its own case. All three cases fail before the build.

## Test cases
In case 1 each name in capitals is a line that starts with `## ` and the name: DONE is `## Done when`, NEXT is `## Next`.

1. `doneCommand`. DONE, `` `a b` ``, a blank line, NEXT, `` `c` ``: `a b`; the same with `\r\n` line ends. `undefined` for: DONE with `` `a` `` and `` `b` `` on two lines; DONE with the line `x`; NEXT with `` `a` `` and no DONE; DONE with the line `a` between two lines of three backticks.
2. `sameNumber`, in a temporary folder with the empty files "a/frd/FRD-01-y.md" and "a/frd/FRD-020-z.md". The spec need not exist; its path is `join(root, "a/specs", <name>)`. For `SPEC-01-x.md` and for `SPEC-01-2-x.md` with `"frd"`: `join(root, "a/frd/FRD-01-y.md")`. For `SPEC-01-x.md` with `"tp"`: `undefined`, and once "a/tp/TP-01-y.md" is written, that path. With `"frd"`, `undefined` for `SPEC-02-x.md`, although `FRD-020` starts with the same digits, for `SPEC-020-x.md`, since the number of such a spec has two digits, and for `x.md`.
3. `MAP` of `scripts/mutation.ts`: the lists of `scripts/drift.ts`, `scripts/history.ts` and `scripts/testfiles.ts` hold `test/last-approved.test.ts`, the list of `scripts/pre-commit.ts` holds `test/review-record.test.ts`, and the list of `scripts/check.ts` holds `test/check-shared.test.ts`. SPEC-18-2 and SPEC-18-3 left the first four entries to this step. Every list keeps what it had.

## Build
```ts
// The one command under Done when, without its backticks; undefined when there is not exactly one.
export function doneCommand(text: string): string | undefined;
// The FRD or the TP with the number of a spec, in the folder beside specs/; undefined when there is none.
export function sameNumber(specPath: string, folder: "frd" | "tp"): string | undefined;
```
1. `doneCommand` holds the two lines of the `done` branch that find the command: every match of `` /`([^`\n]+)`/g `` in the Done when section. The `done` branch calls it and keeps its message, `Done when must hold exactly one backticked command`, its output and its exit codes. It still refuses a spec that is not approved before it looks for the command.
2. `sameNumber` holds the lookup of `specFails`: the number is what `/^SPEC-(\d{2})-/` finds in the file name, and the file is the first one of `join(dirname(specPath), "..", folder)` that starts with `FRD-<number>-`, or `TP-<number>-` for `"tp"`. The path returned is that folder joined with the file name. `specFails` calls it with `"frd"`, and still reads the FRD only below format 2.
3. The default of `--date` in the `approve` branch is `today()`, imported from `scripts/drift.ts`, in place of the UTC day written out there. If SPEC-01-1 was built first, that default is already the helper that `today` is another name of: leave it.

Change nothing else in the `approve` branch: this step leaves `approve` as it is, and its refusals come with step B-11. Do not use `nnFile` for `sameNumber`: it also asks `kindOf`, so it could find another file than the format 1 check does. Leave `bun run typecheck` and `bun run format:check` passing.

## Done when
`bun test test/check-shared.test.ts --timeout 120000 && bun test test/check.test.ts test/frozen-formats.test.ts test/mutation.test.ts --timeout 120000`

## Out of scope
`scripts/review-doc.ts` (SPEC-18-8), running a done command and `check.ts review-doc` (SPEC-18-9).

## Open questions
None.
