# SPEC-15-1: The fingerprint leaves out the Blocked by line

Status: Approved (2026-12-07)
Approval: content 3IDPCQORzYYG; rows ../frd/FRD-15-spec-blockers.md FR-CHAIN-15-4=i1VM13AXkZUG,RULE-3=N5RPuWH0c0iq,EX-13=xtWTCFLow4Vy,EX-14=JVNm719LqeHp
Rests on: ../frd/FRD-15-spec-blockers.md
Blocked by: none

## Summary

The fingerprint of a document leaves out the `Blocked by:` header line, as it does the `Links:` line, so adding or changing the line makes no approved spec fail and approves nothing again, while any other change still does. It answers REQ-43 and D-57 (3), and is the first of six specs.

Last change: 2026-12-07, first draft

One spec is one agent run: at most 80 lines, 3 files and one done command. Too big: split it into another spec, never add context. A spec decides nothing new.

## Rows

| EX-13 | RULE-3 | positive | An approved spec, and a "Blocked by: none" line is added under its header | status runs | the spec still passes and nothing is suspect |
| EX-14 | RULE-3 | negative | The same, and a word of its Build section also changes | status runs | it fails: body changed since approval |

## Files
| Path | Create or change | Holds |
|---|---|---|
| `scripts/drift.ts` | Change | `normalize` drops the `Blocked by:` line of the header before `normalizeV1` reads the text (EX-13, EX-14) |
| `test/drift.test.ts` | Change | The EX-13 and EX-14 tests, each on a small approved spec in a temporary folder (EX-13, EX-14) |
| `.changeset/spec-blocked-by-fingerprint.md` | Create | A minor changeset: the fingerprint ignores a Blocked by line |

## Reuses
- `scripts/drift.ts` `normalize`, `headerLine`, `linksLine`: the lookup of a header line above the first `## ` heading, which is how `Links:` is left out.
- `scripts/drift.ts` `same`: a stored fingerprint still matches under either normalizer.
- Precedent: the Links rule in `test/drift.test.ts`.

## Tests first
EX-13, EX-14, written before the code, without it in view. EX-13 fails before the build because the added line changes the fingerprint and status reports the body changed; EX-14 passes before and after and holds the boundary.

## Build
In `normalize` only, find the header `Blocked by:` line with `headerLine(lines, "Blocked by")` and remove it before calling `normalizeV1`. A `Blocked by:` line below the first heading stays in. `normalizeV1` is frozen and does not change.

## Done when
`bun test test/drift.test.ts`

## Out of scope
The check of the line (SPEC-15-2, SPEC-15-3), the graph and the command (SPEC-15-4, SPEC-15-5), the skill (SPEC-15-6). Writing the line into the existing specs.

## Open questions
None.
