# SPEC-14-6: The migration's coverage scan reads the list

Status: Approved (2026-12-04)
Approval: content 5SSHJW6F-cYt; rows ../frd/FRD-14-where-tests-live.md FR-CHAIN-14-3=257JAI9M4Ite,FR-CHAIN-14-4=2UZktPJVVR5D,FR-CHAIN-14-5=pNXrQ9KGFmIE,FR-CHAIN-14-6=ioSbtUXevDoo,RULE-3=dD4EcEVli4eN,EX-14=QwTYqQnywdKQ
Rests on: ../frd/FRD-14-where-tests-live.md
Blocked by: none

## Summary

The coverage scan of the migration dry run reads the list of test files under the format it checks, so a dead tag in a nested folder shows as failing under format 6. It answers REQ-47 LD-2 (D-56), after SPEC-14-5.

Last change: 2026-12-04, first draft

One spec is one agent run: at most 80 lines, 3 files and one done command. Too big: split it into another spec, never add context. A spec decides nothing new.

## Rows

| EX-14 | RULE-3 | boundary | The project is pinned to format 5, and apps/x/test/a.test.ts holds a dead tag | the migration to format 6 is run as a dry run | it lists the dead tag as failing under format 6 |

## Files
| Path | Create or change | Holds |
|---|---|---|
| `scripts/migrate.ts` | Change | `failsAt` is exported, and its coverage scan reads `testFiles(root, n >= 6)` in place of `root/test` (EX-14) |
| `test/migrate.test.ts` | Change | The EX-14 test, which calls `failsAt(root, 6)` on a small chain in a temporary folder (EX-14) |

## Reuses
- `testFiles`, the list SPEC-14-1 creates, `scripts/trace.ts` `traceFails`: its `n` argument already is the format checked.
- `scripts/migrate.ts` `failsAt`: the one place the scan runs.
- Precedent: the dry-run tests in `test/migrate.test.ts`.

## Tests first
EX-14, written before the code, without it in view. It fails before the build because the scan reads only `root/test` and does not see the dead tag in `apps/x/test`. The test calls `failsAt` directly: the newest format is still 5, so a dry run to 6 has no target yet.

## Build
In `failsAt`, replace the `tests` folder lines by `const tests = testFiles(root, n >= 6)` and `if (tests.length) fails.push(...traceFails(join(root, "docs"), tests, n).fails)`. Add `export` to `failsAt`.

## Done when
`bun test test/migrate.test.ts`

## Out of scope
Raising the newest format to 6: the release step. The hook (SPEC-14-5).

## Open questions
None.
