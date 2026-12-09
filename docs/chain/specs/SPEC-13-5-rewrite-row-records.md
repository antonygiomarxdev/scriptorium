# SPEC-13-5: A one-shot rewrite of old records to rows

Status: Approved (2026-12-04)
Approval: content 0Zq9vi9oLRuW; rests on ../frd/FRD-13-narrow-reapproval.md MV7efrmwPKwE
Rests on: ../frd/FRD-13-narrow-reapproval.md
Blocked by: none

## Summary

`bun scripts/drift.ts rewrite-records [root]` rewrites the Approval line of each approved spec that is not suspect from the whole-parent hash to the row record, at any format pin, and lists each suspect spec without touching it. It replaces the migrate step this spec first held, which D-55 made unnecessary: no format gates the row record. It answers REQ-44 LD-1 (D-49, D-55), after SPEC-13-3.

Last change: 2026-12-04, a command that does not depend on the pin, instead of a format 6 migrate step (D-55); before that, first draft

One spec is one agent run: at most 80 lines, 3 files and one done command. Too big: split it into another spec, never add context. A spec decides nothing new.

## Rows

| EX-19 | RULE-3 | positive | A project pinned to format 5, and an approved spec that is not suspect, with a record of the old form | the rewrite of the records runs | the Approval line lists the rows, the body fingerprint is the same and no other line changes |
| EX-20 | RULE-3 | boundary | The same, and a second approved spec that is suspect | the rewrite of the records runs | the file of the suspect spec is unchanged, and the output lists it |

## Files
| Path | Create or change | Holds |
|---|---|---|
| `scripts/drift.ts` | Change | `rowRecordRewrites(root)` and the verb `rewrite-records`: for each approved spec with a whole-parent record that is not suspect, its Approval line in the row form; each suspect spec listed as "left as it is: <spec>" (EX-19, EX-20) |
| `test/drift.test.ts` | Change | The EX-19 and EX-20 tests, each on a small chain in a temporary folder (EX-19, EX-20) |

## Reuses
- `scripts/drift.ts` `driftReport`: whether a spec is suspect.
- The record writer of SPEC-13-1 and the old-record read of SPEC-13-2: the row form to write, and the specs that still hold the old one.
- `scripts/migrate.ts` `specsOf`: the listing of the specs of a project; no change to `migrate.ts`.

## Tests first
EX-19, EX-20, written before the code, without it in view. Each fails before the build because `rowRecordRewrites` does not exist; the tests call it on a chain in a temporary folder.

## Build
`rowRecordRewrites(root)` takes the approved specs, drops each one that `driftReport` reports, and for the rest writes the Approval line with the record of SPEC-13-1, changing no other line and keeping line endings; it returns the suspect specs for the output. The verb prints one line per rewritten spec and one per suspect spec, and exits 0. A spec whose Approval line already lists rows is skipped.

## Done when
`bun test test/drift.test.ts`

## Out of scope
A migrate step and a format bump: none is needed (D-55). Clearing a suspect spec: the owner's act.

## Open questions
None.
