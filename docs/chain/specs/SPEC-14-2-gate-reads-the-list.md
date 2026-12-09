# SPEC-14-2: The gate reads tags from every test file

Status: Approved (2026-12-04)
Approval: content 4eXrl_Ths8fn; rows ../frd/FRD-14-where-tests-live.md FR-CHAIN-14-1=g5kLfTbQZfFZ,FR-CHAIN-14-2=86MfAJJAOjcx,RULE-1=SbfjiiqhJyyz,RULE-2=jTMzBIv7zeYJ,EX-1=bTLUDd2Z0Plr,EX-5=eSgXMCq4dyZ8,EX-6=CVHubMJNXu6m,EX-7=k8vEEBt9gglL
Rests on: ../frd/FRD-14-where-tests-live.md
Blocked by: none

## Summary

The edit hook and the pre-commit gate look for the tags of the rows a spec quotes in every test file of the project, at every format, so a tagged test in `apps/x/test` unlocks its file. It answers REQ-47 LD-2 (D-56), after SPEC-14-1.

Last change: 2026-12-04, first draft

One spec is one agent run: at most 80 lines, 3 files and one done command. Too big: split it into another spec, never add context. A spec decides nothing new.

## Rows

| EX-5 | RULE-2 | positive | An approved spec rests on an FRD, quotes EX-1 and names apps/x/src/a.ts, and apps/x/test/a.test.ts holds the tag for FRD-01 EX-1 | the agent edits apps/x/src/a.ts | the edit goes ahead |
| EX-6 | RULE-2 | negative | The same, and no file holds the tag | the agent edits apps/x/src/a.ts | it is refused with "write the tests first: FRD-01/EX-1" |
| EX-7 | RULE-2 | boundary | The same as EX-5, and the project is pinned to format 5 | the agent edits apps/x/src/a.ts | the edit goes ahead |

## Files
| Path | Create or change | Holds |
|---|---|---|
| `scripts/gate.ts` | Change | `untested` reads the tags from `testFiles(root)` in place of the folders `test` and `tests` (EX-5, EX-6, EX-7) |
| `test/gate.test.ts` | Change | One test per row above, each on a small chain in a temporary folder (EX-5, EX-6, EX-7) |

## Reuses
- `testFiles`, the list SPEC-14-1 creates, and `scripts/trace.ts` `scanTags`: the list and the scan (SPEC-14-1).
- `scripts/gate.ts` `untested`: the one place the gate reads tags.
- Precedent: `test/gate.test.ts` tests for the "write the tests first" refusal.

## Tests first
EX-5, EX-6, EX-7, written before the code, without it in view. EX-5 and EX-7 fail before the build because the tag in `apps/x/test` is not read and the edit is refused; EX-6 passes before and after and holds the message.

## Build
In `untested`, replace the `dirs` line and the `scanTags(...dirs)` call by `scanTags(...testFiles(root))`. Nothing else changes: the refusal text, the format of the project and the exemptions stay as they are.

## Done when
`bun test test/gate.test.ts`

## Out of scope
Trace, the graph, the hook and migrate (SPEC-14-3 to SPEC-14-6).

## Open questions
None.
