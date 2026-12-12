# SPEC-04-5: The edit hook fails closed and covers notebooks

Status: Approved (2026-12-10)
Approval: content rPCXZhP2wEt6; rows ../frd/FRD-04-gate-before-code.md FR-CHAIN-04-1=G2aq8vOCNT-6,FR-CHAIN-04-2=iKG6PUpDhSMm,FR-CHAIN-04-4=xAr7EcqHtHbK,FR-CHAIN-04-5=blXRUO31URmS,RULE-1=SfwGgNP82DdB,EX-16=Uo92mx-N-bav,EX-17=5-YOOBphjR8F,EX-18=BG-piu0y_sjs
Rests on: ../frd/FRD-04-gate-before-code.md
Blocked by: none

## Summary

A hook error refuses the edit; NotebookEdit is gated; the plugin's hook configuration runs the edit hook for every editing tool.

Last change: 2026-11-20, first draft

## Rows

| EX-16 | RULE-1 | negative | The host sends the edit hook input it cannot parse | the edit hook runs | it exits 2 and says why: an error never allows an edit |
| EX-17 | RULE-1 | negative | No spec lists notes/a.ipynb | the agent edits notes/a.ipynb with NotebookEdit | it is refused |
| EX-18 | RULE-1 | positive | The plugin is installed | its hook configuration is read | a PreToolUse entry runs the edit hook for Edit, Write, MultiEdit and NotebookEdit |

## Files
| Path | Create or change | Holds |
|---|---|---|
| `scripts/hook-gate.ts` | Change | Unparsable input or any error exits 2 with the reason; notebook_path is read |
| `hooks/hooks.json` | Change, only if a test fails | The PreToolUse entry and its matcher |

## Reuses
- `scripts/gate.ts` `gateFile`: the refusal the hook passes on.
- Precedent: SPEC-04-3-hook-and-pre-commit.md, which added the hook.

## Tests first
EX-16, EX-17, EX-18, written by a tester who has not seen the code; each test carries a covers tag with the slice, FRD and id.

## Build
EX-18 reads hooks/hooks.json in a test.

## Done when
`bun test test/hooks.test.ts`

## Out of scope
Edits through a shell.

## Open questions
None.
