# SPEC-01-22: The affected-test plan adds the border test

Status: Approved (2026-12-21)
Approval: content mEFAsPoEyyDI; rests on ../../requests/REQ-64-organise-the-code-by-domain.md ijmxt2BgRJpm
Rests on: ../../requests/REQ-64-organise-the-code-by-domain.md
Blocked by: SPEC-01-20

## Summary

One run: `plan` in `scripts/affected.ts` adds the border test file (named borders.test.ts, in the test folder) whenever a `.ts` file under `scripts/` or `src/` changed, because the border test reads files and no import links it to the code it checks. It answers REQ-64 SD-7.

Last change: 2026-12-21, first draft

One spec is one agent run: at most 80 lines, 3 files and one done command. Too big: split it into another spec, never add context. A spec decides nothing new.

## Rows
- SD-7: the border test runs whenever a file of `scripts/` or `src/` changes, because it reads files and no import links it to the code it checks; the affected-test plan of CI adds it.

## Files
| Path | Create or change | Holds |
|---|---|---|
| `scripts/affected.ts` | Change | `plan` adds the border test file for a changed `scripts/*.ts` or `src/**/*.ts` (SD-7) |
| `.changeset/affected-borders.md` | Create | A patch changeset: a change to the code also runs the border test |

## Reuses
- `scripts/affected.ts` `plan`: it already builds the set of test files; only one more member is added.

## Tests first
SD-7, in `test/affected.test.ts`, written first and watched failing, tagged `covers: ops/REQ-64/SD-7`. `plan(["scripts/drift.ts"])` returns the tests of `drift.ts` in the map and also the border test file; `plan(["src/a/part.ts"])` returns `"all"` while that file has no map entry, as before; `plan(["test/drift.test.ts"])` does not contain the border test file; `plan(["docs/x.md"])` is `"none"`. A mutant that drops the new rule fails the first test.

## Build
In `plan`, after the loop, when some changed non-doc file matches `/^(scripts|src)\/.*\.ts$/` and the result is a list, add the border test file to the set before sorting. A result of `"all"` or `"none"` is returned as it is.

## Done when
`bun test test/affected.test.ts`

## Out of scope
The border test itself (SPEC-01-20) and map entries for the parts of `src`.

## Open questions
None.
