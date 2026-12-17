# SPEC-15-2: A spec must carry a Blocked by line

Status: Approved (2026-12-17)
Approval: content pFi5po1GBkXb; rows ../frd/FRD-15-spec-blockers.md FR-CHAIN-15-1=nStGI_O6R604,FR-CHAIN-15-2=XYk_8BsrufJv,FR-CHAIN-15-3=k59YBKwIYACI,RULE-1=dyPWXEZEoE4N,RULE-2=qy8XIRPiQiWG,EX-2=wrKh5YHuI2g5,EX-8=qRKy6Jj4gUSV,EX-10=W0vmzowaZmYb,EX-11=tqFaYk46vQJa,EX-12=OOII-F2lj-1N
Rests on: ../frd/FRD-15-spec-blockers.md
Blocked by: none

## Summary

The spec check fails a spec with no `Blocked by:` line in its header as a format 6 failure, and prints it as a warning below format 6. A line `Blocked by: none` passes. A helper reads the line for the specs after this one. It answers REQ-43 and D-57 (1, 2), after nothing else.

Last change: 2026-12-16, Holds and Build name the message the code emits (it names the spec)

One spec is one agent run: at most 80 lines, 3 files and one done command. Too big: split it into another spec, never add context. A spec decides nothing new.

## Rows

| EX-2 | RULE-1 | positive | A spec has "Blocked by: none" | the spec check runs | it passes |
| EX-8 | RULE-1 | boundary | A spec holds the line "Blocked by: none" below its first heading and none in its header, and the project is pinned to format 6 | the spec check runs | it fails as a spec with no "Blocked by:" line in its header |
| EX-10 | RULE-2 | negative | The project is pinned to format 6 and a spec has no "Blocked by:" line | the spec check runs | it fails naming the spec |
| EX-11 | RULE-2 | boundary | The same, and the project is pinned to format 5 | the spec check runs | it passes and prints the failure as a warning |
| EX-12 | RULE-2 | positive | The project is pinned to format 6 and a spec has "Blocked by: none" in its header | the spec check runs | it passes with no warning |

## Files
| Path | Create or change | Holds |
|---|---|---|
| `scripts/check.ts` | Change | `blockedBy(text)`: the names on the header `Blocked by:` line, or undefined when there is none; `checkSpec` adds `[format 6] "Blocked by:" line missing in the header: <spec file name>` when it is undefined (EX-2, EX-8, EX-10, EX-11, EX-12) |
| `test/check.test.ts` | Change | One test per row above, on a spec text and a project pin (EX-2, EX-8, EX-10, EX-11, EX-12) |
| `.changeset/spec-blocked-by-line.md` | Create | A minor changeset: every spec carries a Blocked by line, a format 6 check |

## Reuses
- `scripts/check.ts` `restsOn`: the same lookup in the first 20 lines of the header; `blockedBy` follows its shape.
- `scripts/check.ts` `checkSpec`, and the `[format N]` tag with `gate` in `scripts/format.ts`: a tagged failure is a warning below N.
- Precedent: the `[format 2]` no-Rests-on failure in `scripts/check.ts`.

## Tests first
EX-2, EX-8, EX-10, EX-11, EX-12, written before the code, without it in view. EX-8 and EX-10 fail before the build because a spec with no line passes; EX-2, EX-11 and EX-12 pass before and after and hold the boundaries.

## Build
`blockedBy(text)` reads the first 20 lines for `^Blocked by:\s*(.*)$` and returns the names split on commas and trimmed, with `none` as an empty list; undefined when no line. It stops at the first `## ` heading, so a line in the body is not read. In `checkSpec`, when it returns undefined, push `[format 6] "Blocked by:" line missing in the header: ` followed by the spec's file name (`basename(specPath)`), so the failure names the spec. Order and names are checked by SPEC-15-3.

## Done when
`bun test test/check.test.ts`

## Out of scope
Whether a name is a spec, and whether it is earlier (SPEC-15-3). Writing the line into the specs that exist: the check will warn about them below format 6.

## Open questions
None.
