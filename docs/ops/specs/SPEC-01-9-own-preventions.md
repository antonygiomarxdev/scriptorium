# SPEC-01-9: This repository declares a judgment for each repeated cause

Status: Approved (2026-12-10)
Approval: content ANZV_rI-lff1; rests on ../../requests/REQ-48-reach-own-format.md RT1Zm_AhGxMc
Rests on: ../../requests/REQ-48-reach-own-format.md
Blocked by: none

## Summary

Before this repository moves its pin to format 3, every cause of `docs/metrics/rework.md` with 2 or more open findings gets a `judgment: <reason>` Prevention cell, by the owner's decision of 2026-12-10. All 12 stay open and visible, findings included. No cause gets a check row: the checks that exist for C-1 and C-9 predate most of their findings, so they would close them by date, not prevent them. It answers REQ-48 LD-1 and LD-2 (D-58), after metrics SPEC-05-1 to SPEC-05-3 are built, and before SPEC-01-10 moves the pin.

Last change: 2026-12-10, every repeated cause, C-1 and C-9 included, goes to judgment; no CHECKS.md

One spec is one agent run: at most 80 lines, 3 files and one done command. Too big: split it into another spec, never add context. A spec decides nothing new.

## Rows

- LD-1 (the issue's option 1): a prevention may be a checks command, a gate or hook stage, or a baseline ratchet (a count that may only fall and is refused when it rises), each with a replay of the failure it stops. The rework check accepts any of the three. A judgment cause no tool catches stays open and visible; it is not closed by a check that cannot fail.
- LD-2: Scriptorium migrates itself from format 2 to 5 as part of this request, one format at a time, writing the preventions LD-1 allows for its own causes and fixing what each format fails.

## Files
| Path | Create or change | Holds |
|---|---|---|
| `docs/metrics/rework.md` | Change | The Prevention cell `judgment: <reason>` and the Since cell `2026-12-10` of the 12 repeated causes; every finding stays (LD-1, LD-2) |

## Reuses
- `scripts/rework.ts` `reworkFails` and `reworkNotes` (after SPEC-05-1 to SPEC-05-3): the check that must come back empty, and the lines that keep the causes visible.
- Precedent: SPEC-01-5-larder-rework-queue.md, the ops spec that gave the example project its queue.

## Tests first
LD-1, LD-2: the done command below fails before the edits, with the 12 lines `found N times with no prevention`, and passes after them.

## Build
1. In `docs/metrics/rework.md`, set the Prevention cell of each cause below to its judgment, and its Since cell to `2026-12-10`. Delete no finding row.
   - C-1: `judgment: a missing example is seen only by a mutant or a review; the rule check for FRD examples predates most findings`
   - C-2: `judgment: whether a Holds clause has a row behind it is a reading of its meaning`
   - C-3: `judgment: which file a change needs is known only once it is built`
   - C-4: `judgment: whether a user needs a behavior is the owner's call`
   - C-5: `judgment: whether a test can assert a row depends on what the row means`
   - C-6: `judgment: the lead's own text has no source a tool can read`
   - C-8: `judgment: a rule only in prose has nothing a tool reads until it becomes a check`
   - C-9: `judgment: each pair of checks that disagree is found one at a time; the kind parity test predates most findings`
   - C-10: `judgment: by its definition no check catches it; each finding becomes its own check`
   - C-12: `judgment: whether a fixture reads as real depends on each check's own reading`
   - C-13: `judgment: repeated code is found by reading; a tool would flag look-alikes`
   - C-14: `judgment: whether research could answer a question is a judgment`
2. Update the Last change line and the "Blocking today" line. Change no other row.
3. Do not create `docs/CHECKS.md`: no check of format 3 asks for the file, and a judgment cell names no check row.

## Done when
`bun -e "const f = (await import('./scripts/rework.ts')).reworkFails('.'); console.log(f.join('\n')); process.exit(f.length ? 1 : 0)"`

## Out of scope
The pin move (SPEC-01-10). It must wait for this spec by hand: the migration's `failsAt` in `scripts/migrate.ts` does not read the rework queue, so its dry run passes format 3 while the queue still fails. Formats 4 and 5: after the pin moves.

## Open questions
None.
