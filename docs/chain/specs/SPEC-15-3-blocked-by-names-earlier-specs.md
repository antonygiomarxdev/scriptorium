# SPEC-15-3: A Blocked by name is a strictly earlier spec of the folder

Status: Approved (2026-12-07)
Approval: content A53f0u8LPX0_; rows ../frd/FRD-15-spec-blockers.md FR-CHAIN-15-1=nStGI_O6R604,FR-CHAIN-15-2=XYk_8BsrufJv,RULE-1=dyPWXEZEoE4N,EX-1=xywjuv_L5o-u,EX-3=hRQ_tMkstPp8,EX-4=Ti5VfL1b1tNO,EX-5=6vrKvVe9kVB-,EX-6=cX2J6vgFQTnj,EX-7=Ekd-huIpF_Ua,EX-9=ZjrifZdQc3NW
Rests on: ../frd/FRD-15-spec-blockers.md
Blocked by: SPEC-15-2

## Summary

The spec check fails a name on the `Blocked by:` line that is not a spec of the same folder, or is not strictly earlier by its number NN and then k read as numbers, as a format 6 failure; below format 6 it is a warning. So the blockers can never form a cycle. It answers REQ-43 and D-57 (1), after SPEC-15-2.

Last change: 2026-12-07, first draft

One spec is one agent run: at most 80 lines, 3 files and one done command. Too big: split it into another spec, never add context. A spec decides nothing new.

## Rows

| EX-1 | RULE-1 | positive | SPEC-01-7 has "Blocked by: SPEC-01-4, SPEC-01-6", and both are specs of its folder | the spec check runs | it passes |
| EX-3 | RULE-1 | negative | SPEC-01-7 has "Blocked by: SPEC-01-9", and the project is pinned to format 6 | the spec check runs | it fails naming SPEC-01-7 and SPEC-01-9 as not earlier |
| EX-4 | RULE-1 | negative | SPEC-01-7 has "Blocked by: SPEC-01-7", and the project is pinned to format 6 | the spec check runs | it fails naming SPEC-01-7 as not earlier |
| EX-5 | RULE-1 | negative | SPEC-01-7 has "Blocked by: SPEC-01-3", the folder has no SPEC-01-3, and the project is pinned to format 6 | the spec check runs | it fails naming SPEC-01-3 as not a spec of this folder |
| EX-6 | RULE-1 | boundary | SPEC-01-10 has "Blocked by: SPEC-01-9" | the spec check runs | it passes, because 9 is read as a number before 10 |
| EX-7 | RULE-1 | boundary | SPEC-02-1 has "Blocked by: SPEC-01-4", and both are in the same folder | the spec check runs | it passes, because 01 comes before 02 |
| EX-9 | RULE-1 | boundary | The project is pinned to format 5, and SPEC-01-7 has "Blocked by: SPEC-01-9" | the spec check runs | it passes and prints the failure as a warning |

## Files
| Path | Create or change | Holds |
|---|---|---|
| `scripts/check.ts` | Change | `checkSpec` reads the names with `blockedBy` and adds a `[format 6]` failure for each name that is not a file `SPEC-NN-k*.md` of the spec's folder or is not strictly earlier (EX-1, EX-3, EX-4, EX-5, EX-6, EX-7, EX-9) |
| `test/check.test.ts` | Change | One test per row above, on a temporary folder with the sibling specs (EX-1, EX-3, EX-4, EX-5, EX-6, EX-7, EX-9) |
| `.changeset/spec-blocked-by-names.md` | Create | A minor changeset: a Blocked by name must be a strictly earlier spec of the folder |

## Reuses
- The names helper that SPEC-15-2 adds to the same file, and `siblingFails` in `scripts/check.ts`: the walk over the specs of the folder and the `[format N]` tag.
- `scripts/check.ts` `checkSpec`: the one place the spec check collects failures.
- Precedent: `siblingFails` in `scripts/check.ts`, the other check across the specs of a folder.

## Tests first
EX-1, EX-3, EX-4, EX-5, EX-6, EX-7, EX-9, written before the code, without it in view. EX-3, EX-4 and EX-5 fail before the build because the names are not read; EX-1, EX-6, EX-7 and EX-9 pass before and after and hold the boundaries.

## Build
For each name, split it as `SPEC-(\d+)-(\d+)`: fail `"Blocked by " + name + ": not a spec of this folder"` when no file of the folder starts with the name followed by `-` or `.md`; else fail `name + " is not earlier than " + this spec` unless NN is lower, or equal and k lower, compared as numbers. A spec naming itself is not earlier. All failures carry the `[format 6]` prefix.

## Done when
`bun test test/check.test.ts`

## Out of scope
The missing line (SPEC-15-2), the graph and the command (SPEC-15-4, SPEC-15-5).

## Open questions
None.
