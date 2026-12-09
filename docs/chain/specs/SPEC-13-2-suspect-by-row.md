# SPEC-13-2: A spec is suspect only when a recorded row changed

Status: Approved (2026-12-04)
Approval: content 5tn0tKSGu9Zm; rests on ../frd/FRD-13-narrow-reapproval.md MV7efrmwPKwE
Rests on: ../frd/FRD-13-narrow-reapproval.md
Blocked by: none

## Summary

Drift checks a spec with a row record against the rows it lists: it fails the spec, naming the row, when a listed row has other text or is gone, and passes it when only other rows of the parent changed or only spacing did. It answers REQ-44 LD-1 (D-49), after SPEC-13-1.

Last change: 2026-12-04, first draft

One spec is one agent run: at most 80 lines, 3 files and one done command. Too big: split it into another spec, never add context. A spec decides nothing new.

## Rows

| EX-1 | RULE-1 | positive | An approved spec quotes EX-1, which names RULE-1, its record lists EX-1 and RULE-1 of its FRD, and a new row EX-9 is added to that FRD | status runs | the spec passes |
| EX-2 | RULE-1 | boundary | The same, and EX-2, a row the spec does not quote and EX-1 does not name, is reworded | status runs | the spec passes |
| EX-5 | RULE-2 | negative | The spec of EX-1, and the text of EX-1 changes in its FRD | status runs | it fails: suspect, and names EX-1 |
| EX-6 | RULE-2 | negative | The same, and EX-1 is as recorded while RULE-1, which it names, changes | status runs | it fails: suspect, and names RULE-1 |
| EX-7 | RULE-2 | negative | The same, and EX-1 is removed from its FRD | status runs | it fails: suspect, and names EX-1 as missing |
| EX-8 | RULE-2 | boundary | The same, and EX-1 changes only in runs of spaces, blank lines or line endings | status runs | the spec passes |
| EX-4 | RULE-1 | boundary | An approved FRD rests on its PRD, and one row of the PRD is reworded | status runs | the FRD is suspect, because only a spec has a row record |

## Files
| Path | Create or change | Holds |
|---|---|---|
| `scripts/drift.ts` | Change | `parseApproval` reads the `rows` part; `driftReport` compares each listed row's hash with the graph and reports the first that differs or is missing (EX-1, EX-2, EX-5, EX-6, EX-7, EX-8, EX-4) |
| `test/drift.test.ts` | Change | One test per row above, each on a small chain in a temporary folder (EX-1, EX-2, EX-4, EX-5, EX-6, EX-7, EX-8) |

## Reuses
- `scripts/drift.ts` `driftReport`, `driftFails`, `parseApproval`: the check and the message; the cause stays `parent` and the message names the row after the document.
- `scripts/graph.ts` `buildGraph` row hashes, one build per run (SPEC-01-5).
- Precedent: SPEC-13-1-approve-writes-rows.md, the record this reads.

## Tests first
EX-1, EX-2, EX-5, EX-6, EX-7, EX-8, written before the code, without it in view. EX-5, EX-6 and EX-7 fail before the build because the record's `rows` part is not read and the spec passes; EX-1, EX-2, EX-8 and EX-4 pass before and after and hold the boundaries.

## Build
In `parseApproval`, a part `rows <parent> <id>=<hash>,...` fills a map of the row hashes of that parent. In `driftReport`, a spec with that map is suspect when a listed row's hash in the graph differs or the row is absent; the message reads "suspect: <parent>#<id> changed since approval: clear or approve it again", or "... is missing since approval ..." for an absent row. A spec with only the whole-parent hash is checked as before; a document that is not a spec is never given the row form.

## Done when
`bun test test/drift.test.ts`

## Out of scope
Clear, the changes report, the rewrite of old records and the skill. The whole-parent check, which does not change.

## Open questions
None.
