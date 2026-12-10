# SPEC-01-10: This repository moves its pin to format 3

Status: Approved (2026-12-10)
Approval: content DmzF0JoYe1Mj; rests on ../../requests/REQ-48-reach-own-format.md RT1Zm_AhGxMc
Rests on: ../../requests/REQ-48-reach-own-format.md
Blocked by: SPEC-01-9

## Summary

With every repeated cause prevented or left to judgment (SPEC-01-9) and every spec carrying a Reuses section, the migration moves `.scriptorium/config.json` from format 2 to 3. The migration moves the pin only when format 3 passes, so the command itself is the proof. It answers REQ-48 LD-2 (D-58), after SPEC-01-9.

Last change: 2026-12-10, first draft

One spec is one agent run: at most 80 lines, 3 files and one done command. Too big: split it into another spec, never add context. A spec decides nothing new.

## Rows

- LD-2: Scriptorium migrates itself from format 2 to 5 as part of this request, one format at a time, writing the preventions LD-1 allows for its own causes and fixing what each format fails.

## Files
| Path | Create or change | Holds |
|---|---|---|
| `.scriptorium/config.json` | Change | `{ "format": 3 }`, written by the migration (LD-2) |

## Reuses
- `scripts/migrate.ts` `migrate`, run as `bun scripts/check.ts migrate . --apply`: it lists what fails under format 3 and moves the pin only when nothing does.
- Precedent: none in this repository: the pin has been 2 since d6329f5.

## Tests first
LD-2: `bun scripts/check.ts migrate .` lists the failures under format 3 before SPEC-01-9 and the Reuses edits, and lists none after them.

## Build
Run `bun scripts/check.ts migrate .`; when it lists nothing under format 3, run it with `--apply`, which writes the pin. Do not edit the config by hand. Then run `bun scripts/check.ts status .`; it must pass with no `WARN (format 3)` line.

## Done when
`bun scripts/check.ts migrate . --apply`

## Out of scope
Formats 4 and 5: each gets its own spec after this pin moves, written from that format's dry run. Raising NEWEST.

## Open questions
None.
