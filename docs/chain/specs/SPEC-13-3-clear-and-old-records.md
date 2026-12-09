# SPEC-13-3: Clear rewrites the rows, and old records keep working

Status: Approved (2026-12-04)
Approval: content PB4DsoUizspF; rests on ../frd/FRD-13-narrow-reapproval.md MV7efrmwPKwE
Rests on: ../frd/FRD-13-narrow-reapproval.md
Blocked by: none

## Summary

Clear on a spec with a row record rewrites only the row hashes and refuses when the spec's own body changed; clear on a spec with an old whole-parent record writes the row record; a spec with an old record passes while its parent is unchanged and is suspect when any row changes, as before. It answers REQ-44 LD-1 (D-49), after SPEC-13-2.

Last change: 2026-12-04, first draft

One spec is one agent run: at most 80 lines, 3 files and one done command. Too big: split it into another spec, never add context. A spec decides nothing new.

## Rows

| EX-9 | RULE-2 | positive | A spec suspect by EX-1, its body unchanged | the owner clears it | only the row hashes on its Approval line change, and status then passes it |
| EX-10 | RULE-2 | negative | A spec suspect by EX-1, and its own body edited since approval | the owner clears it | clear is refused with "body changed since approval: approve it again" and the file is unchanged |
| EX-15 | RULE-3 | positive | An approved spec whose Approval line holds the hash of its whole FRD, and the FRD is unchanged | status runs | the spec passes |
| EX-16 | RULE-3 | negative | The same, and any row of the FRD is reworded | status runs | it fails: suspect, and names the FRD, as when the record was written |
| EX-18 | RULE-3 | positive | A spec suspect with a record of the old form | the owner clears it | its Approval line now lists the rows, and no other line changes |

## Files
| Path | Create or change | Holds |
|---|---|---|
| `scripts/drift.ts` | Change | `clear` writes the row record for a spec, whatever the format pin, from the row hashes of the document as it is now; the refusals stay (EX-9, EX-10, EX-18, EX-15, EX-16) |
| `test/drift.test.ts` | Change | One test per row above, each on a small chain in a temporary folder (EX-9, EX-10, EX-15, EX-16, EX-18) |

## Reuses
- `scripts/drift.ts` `clear`, `record`, and the record writer of SPEC-13-1: the one function that builds a spec's record.
- `scripts/drift.ts` `same`, `parseApproval`: the body check that makes clear refuse (EX-10) and the old-form read (EX-15, EX-16).
- Precedent: SPEC-13-2-suspect-by-row.md, the check this clears.

## Tests first
EX-9, EX-10, EX-15, EX-16, EX-18, written before the code, without it in view. EX-9 and EX-18 fail before the build because clear writes the whole-parent hash or leaves the old form; EX-10, EX-15 and EX-16 pass before and after and hold the refusal and the old form.

## Build
In `clear`: after the body check, which refuses as now, write the Approval line with the record of SPEC-13-1 when the document is a spec that rests on a document, else the whole-parent record; keep every other line and the line endings. The first line stays `content <hash>` as read. Approve already writes the row form (SPEC-13-1), so a spec approved again leaves the old form.

## Done when
`bun test test/drift.test.ts`

## Out of scope
The changes report, the rewrite of old records and the skill. A check of the old record: it does not change.

## Open questions
None.
