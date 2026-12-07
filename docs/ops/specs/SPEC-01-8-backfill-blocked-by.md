# SPEC-01-8: Give every existing spec a Blocked by line

Status: Approved (2026-12-07)
Approval: content CZI_WLb0BaK1; rests on ../../requests/REQ-43-vertical-specs-with-blockers.md ApUMJpdPoCx4
Rests on: ../../requests/REQ-43-vertical-specs-with-blockers.md
Blocked by: none

## Summary

`bun scripts/drift.ts backfill-blocked-by [root]` inserts `Blocked by: none` into every spec file that lacks the line, directly under its `Fix of:` line or else its `Rests on:` line, in `docs/*/specs`, `examples` and `test/fixtures`, and prints one line per file it changes. A second run prints nothing. The existing specs are all built, so `none` is true. It answers REQ-43 LD-5 and D-57 (2), after SPEC-15-1 and SPEC-15-2.

Last change: 2026-12-07, first draft

One spec is one agent run: at most 80 lines, 3 files and one done command. Too big: split it into another spec, never add context. A spec decides nothing new.

## Rows

- LD-5: the specs that already exist, all built, get the line `Blocked by: none` from one command that inserts it where it is missing and writes only what changes (D-57 (2)).

## Files
| Path | Create or change | Holds |
|---|---|---|
| `scripts/drift.ts` | Change | `backfillBlockedBy(root)` and the verb `backfill-blocked-by`: for each spec file with no `Blocked by:` header line, insert `Blocked by: none` under `Fix of:` or else `Rests on:`, keeping line endings; return the changed paths (LD-5) |
| `test/drift.test.ts` | Change | Tests on a temporary tree: a spec with `Rests on:`, one with `Fix of:`, one that has the line, CRLF, approved spec still approved, second run empty (LD-5) |
| `.changeset/spec-blocked-by-backfill.md` | Create | A minor changeset: a command that backfills the Blocked by line |

## Reuses
- `scripts/drift.ts` `rewrite-records` and `rowRecordRewrites`: a one-shot verb that edits many specs and lists what it changed; this follows its shape.
- `scripts/drift.ts` `lines`, `headerLine`: the line ending and header lookup that keep a CRLF file as it is.
- `scripts/migrate.ts` `specsOf`: the listing of the specs of a project.
- Precedent: SPEC-13-5-rewrite-row-records.md, the one-shot rewrite of approval records.

## Tests first
LD-5, written before the code, without it in view. It fails before the build because the verb `backfill-blocked-by` does not exist and the command exits 2. The tests check: the line lands directly under `Fix of:` when there is one and under `Rests on:` otherwise; a file that has the line is left byte for byte; a CRLF file keeps CRLF; an approved spec has the same fingerprint before and after (SPEC-15-1) and status still passes it; a second run returns no path.

## Build
Walk `docs/*/specs/SPEC-*.md`, `examples/**/specs/SPEC-*.md` and `test/fixtures/**/specs/SPEC-*.md`. For each file with no header line `Blocked by:` (above the first `## `), insert `Blocked by: none` as the next line after `Fix of:` if present, else after `Rests on:`; a file with neither is skipped and reported. Write the file only when it changes. The verb prints one line per changed path, and nothing when none. The lead runs the command once after this spec is built, reviewed and approved, and commits the result.

## Done when
`bun test test/drift.test.ts`

## Out of scope
Real blockers for existing specs: every one is built, so `none` is the honest value. The check that requires the line (SPEC-15-2); the fingerprint rule (SPEC-15-1). Approving anything: the owner does. Whether the gate lets the run edit the 95 files: see the report; the edit is the command's output, not an agent edit.

## Open questions
None.
