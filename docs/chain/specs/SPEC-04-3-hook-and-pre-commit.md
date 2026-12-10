# SPEC-04-3: The edit hook and pre-commit

Status: Approved (2026-12-10)
Approval: content kHunS9rw7n5F; rows ../frd/FRD-04-gate-before-code.md FR-CHAIN-04-1=G2aq8vOCNT-6,FR-CHAIN-04-2=iKG6PUpDhSMm,FR-CHAIN-04-4=xAr7EcqHtHbK,FR-CHAIN-04-5=blXRUO31URmS,FR-CHAIN-04-6=ZYVrONMG_HMQ,RULE-1=SfwGgNP82DdB,RULE-3=aoDD3xrRDthO,EX-9=Xijr1TdLocbE,EX-12=RhxDHsW_l-Ld,EX-13=NIukgebyIHSY
Rests on: ../frd/FRD-04-gate-before-code.md
Blocked by: none

## Summary

A PreToolUse hook runs gateFile before every edit and refuses with its text; pre-commit runs it on staged files; a format 1 project only warns.

Last change: 2026-11-20, first draft

## Rows

| EX-9 | RULE-1 | negative | A commit stages scripts/b.ts and no approved spec lists it | pre-commit runs | it fails and names scripts/b.ts |
| EX-12 | RULE-3 | positive | A format 1 project and no spec lists scripts/b.ts | the agent edits scripts/b.ts | the edit goes ahead and prints "WARN (format 2):" with the refusal text |
| EX-13 | RULE-3 | boundary | A project has no docs/PRODUCT.md | the agent edits any file | the hook does nothing |

## Files
| Path | Create or change | Holds |
|---|---|---|
| `scripts/hook-gate.ts` | Create | Reads the edited path from the host's JSON on stdin; exit 2 with the refusal, exit 0 when allowed or not a chain project; a hook error refuses |
| `hooks/hooks.json` | Change | A PreToolUse entry for Edit, Write, MultiEdit and NotebookEdit |
| `scripts/pre-commit.ts` | Change | gateFile on every staged file through gate() with the pin |

## Reuses
- `scripts/gate.ts` `gateFile`: the refusal both the hook and pre-commit ask.
- `scripts/format.ts` `gate`: turns the refusal into a warning under format 1.

## Tests first
EX-9, EX-12, EX-13, written by a tester who has not seen the code; each test carries a covers tag with the slice, FRD and id.

## Build
Under format 1 the refusal prints as a warning and the edit goes ahead.

## Done when
`bun test test/gate.test.ts test/hooks.test.ts`

## Out of scope
Edits made through a shell, which only pre-commit and CI see.

## Open questions
None.
