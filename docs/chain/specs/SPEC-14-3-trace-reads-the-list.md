# SPEC-14-3: Trace reads the list at every format

Status: Approved (2026-12-04)
Approval: content 0pTTAG8hH_lj; rows ../frd/FRD-14-where-tests-live.md FR-CHAIN-14-3=257JAI9M4Ite,FR-CHAIN-14-4=2UZktPJVVR5D,FR-CHAIN-14-5=pNXrQ9KGFmIE,FR-CHAIN-14-6=ioSbtUXevDoo,FR-CHAIN-14-7=ycjLha5Xbgiq,RULE-3=dD4EcEVli4eN,RULE-4=dlB7WHrw8rGh,EX-8=_ToNm9IWArA5,EX-9=tUQHERqBdhUc,EX-10=wpIWhznCT7Kv,EX-15=DdcPKMR2CSNa,EX-16=qbHulu_ZOZDv
Rests on: ../frd/FRD-14-where-tests-live.md
Blocked by: none

## Summary

`trace` with no folder reads the list of test files at every format, since reading more tests only removes uncovered failures; a dead tag in a file outside the root `test` and `tests` folders fails at format 6 and is a warning below. Folders given by hand are read as given, and a project with only a root test folder sees no change. It answers REQ-47 LD-2 (D-56), after SPEC-14-2.

Last change: 2026-12-04, first draft

One spec is one agent run: at most 80 lines, 3 files and one done command. Too big: split it into another spec, never add context. A spec decides nothing new.

## Rows

| EX-8 | RULE-3 | positive | The project is pinned to format 6, and the only tags are in apps/x/test/a.test.ts, covering every approved example | trace runs with no folder | it passes and reports no uncovered example |
| EX-9 | RULE-3 | negative | The project is pinned to format 6, and apps/x/test/a.test.ts tags FRD-01 EX-99, which no FRD defines | trace runs with no folder | it fails and names the tag as dead |
| EX-10 | RULE-3 | boundary | The same, and the project is pinned to format 5 | trace runs with no folder | it passes and prints the dead tag as a warning |
| EX-15 | RULE-4 | positive | A project with tests in apps/x/test and in test/, and one folder given | trace runs with that folder | it reads only the files of that folder |
| EX-16 | RULE-4 | boundary | A project with only a root test folder | the gate and trace run | their output is the same as before this change |

## Files
| Path | Create or change | Holds |
|---|---|---|
| `scripts/check.ts` | Change | `trace` with no folder reads `testFiles(root)` at every format (EX-8, EX-9, EX-10, EX-15, EX-16) |
| `scripts/trace.ts` | Change | A dead tag in a file outside the root `test/` and `tests/` carries the `[format 6]` tag, so `gate` makes it a warning below format 6 (EX-9, EX-10) |
| `test/trace.test.ts` | Change | One test per row above, each on a small chain in a temporary folder (EX-8, EX-9, EX-10, EX-15, EX-16) |

## Reuses
- `testFiles`, the list SPEC-14-1 creates, and `scripts/format.ts` `readFormat`.
- `scripts/trace.ts` `traceFails`, and `gate` from `scripts/format.ts`: the `[format N]` tag already turns a failure into a warning below N.
- Precedent: the `[format 6] uncovered:` failure in `traceFails`.

## Tests first
EX-8, EX-9, EX-10, EX-15, EX-16, written before the code, without it in view. EX-8 and EX-9 fail before the build because trace reads only the root folder and sees no tag; EX-10, EX-15 and EX-16 pass before and after and hold the boundaries.

## Build
In `check.ts`, the default of `dirs` for `trace` becomes `testFiles(root)` at every format, since reading more tests only removes uncovered failures; a folder argument still wins. In `traceFails`, where a dead tag is pushed, prefix it with `[format 6] ` when the tag's file, relative to the project root, does not start with `test/` or `tests/`.

## Done when
`bun test test/trace.test.ts`

## Out of scope
The graph callers (SPEC-14-4), the hook (SPEC-14-5) and migrate (SPEC-14-6). The gate (SPEC-14-2).

## Open questions
None.
