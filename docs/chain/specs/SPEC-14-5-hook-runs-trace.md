# SPEC-14-5: The document check hook runs trace when tests are nested

Status: Approved (2026-12-04)
Approval: content Vaaup-x3m_K-; rows ../frd/FRD-14-where-tests-live.md FR-CHAIN-14-3=257JAI9M4Ite,FR-CHAIN-14-4=2UZktPJVVR5D,FR-CHAIN-14-5=pNXrQ9KGFmIE,FR-CHAIN-14-6=ioSbtUXevDoo,RULE-3=dD4EcEVli4eN,EX-13=XSg45ZHvq96w
Rests on: ../frd/FRD-14-where-tests-live.md
Blocked by: none

## Summary

The document check hook runs trace when the project has any test file, not only when it has a root `test/`, and trace applies the format rule of SPEC-14-3. It answers REQ-47 LD-2 (D-56), after SPEC-14-4.

Last change: 2026-12-04, first draft

One spec is one agent run: at most 80 lines, 3 files and one done command. Too big: split it into another spec, never add context. A spec decides nothing new.

## Rows

| EX-13 | RULE-3 | positive | The project is pinned to format 5 and has tests only under apps/x/test | the document check hook runs trace | trace runs and is not skipped |

## Files
| Path | Create or change | Holds |
|---|---|---|
| `scripts/hook-doc-check.ts` | Change | `runTrace` runs trace when the list of test files is not empty, in place of the check for `root/test`; the shortcut comment goes (EX-13) |
| `test/hooks.test.ts` | Change | The EX-13 test, on a small chain in a temporary folder (EX-13) |

## Reuses
- `testFiles`, the list SPEC-14-1 creates, `scripts/format.ts` `readFormat`.
- `scripts/hook-doc-check.ts` `runTrace`, `failures`, `run`: the call stays as it is.
- Precedent: the `runTrace` tests in `test/hooks.test.ts`.

## Tests first
EX-13, written before the code, without it in view. It fails before the build because `runTrace` returns no failure when there is no `root/test`, so the dead tag in `apps/x/test` is not reported.

## Build
In `runTrace`, the condition becomes `testFiles(root).length > 0` at every format, as trace reads the whole list at every format. The command it runs is unchanged.

## Done when
`bun test test/hooks.test.ts`

## Out of scope
Trace itself (SPEC-14-3) and migrate (SPEC-14-6).

## Open questions
None.
