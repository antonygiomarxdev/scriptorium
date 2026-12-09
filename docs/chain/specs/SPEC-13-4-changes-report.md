# SPEC-13-4: A report of what changed in a suspect spec's rows

Status: Approved (2026-12-04)
Approval: content 6qi5plWfCXvZ; rests on ../frd/FRD-13-narrow-reapproval.md MV7efrmwPKwE
Rests on: ../frd/FRD-13-narrow-reapproval.md
Blocked by: none

## Summary

`bun scripts/drift.ts changes <spec>` prints, for each changed or missing row of a spec suspect by a row, the row's id, its old text and its new text, so an agent can say whether the spec still fits. The old text comes from the spec's quote or from the history of the parent. It answers REQ-44 LD-2 (D-49), after SPEC-13-3.

Last change: 2026-12-04, first draft

One spec is one agent run: at most 80 lines, 3 files and one done command. Too big: split it into another spec, never add context. A spec decides nothing new.

## Rows

| EX-11 | RULE-2 | positive | A spec suspect by EX-1, which it quotes verbatim | the changes of the spec are asked for | it prints EX-1, the old text from the spec's quote and the new text from the FRD, and exits 0 |
| EX-12 | RULE-2 | boundary | A spec suspect by RULE-1, which it does not quote, and an earlier commit of the FRD holds RULE-1 with the recorded hash | the changes of the spec are asked for | it prints RULE-1, the old text from that commit and the new text, and exits 0 |
| EX-13 | RULE-2 | negative | The same, and no commit of the FRD holds RULE-1 with the recorded hash | the changes of the spec are asked for | it prints RULE-1 with "old text not found" and the new text, and exits 0 |

## Files
| Path | Create or change | Holds |
|---|---|---|
| `scripts/history.ts` | Change | `rowTextAt(doc, id, hash)`: the line of row `id` in the oldest commit of `doc` whose row has that hash, or undefined (EX-12, EX-13) |
| `scripts/drift.ts` | Change | The verb `changes <spec>`: for each recorded row that differs or is missing, its id, old text and new text (EX-11, EX-12, EX-13) |
| `test/history.test.ts` | Change | One test per row above, on a repository made in a temporary folder (EX-11, EX-12, EX-13) |

## Reuses
- `scripts/history.ts` `commits`, `byId`: the commits of a file and the id to line lookup.
- `scripts/drift.ts` `parseApproval`, `driftReport`: the recorded rows and the ones that differ (SPEC-13-2).
- The spec's own Rows section: the verbatim quote that is the old text for a quoted row.

## Tests first
EX-11, EX-12, EX-13, written before the code, without it in view. Each fails before the build because the verb `changes` does not exist and the command exits 2.

## Build
For each recorded row that differs from the graph or is missing, take the old text from the spec's Rows line with that id when the spec quotes it, else from `rowTextAt` on the parent, else print "old text not found". Print `<id>`, then "old: <text>" and "new: <text>" ("new: missing" for an absent row); exit 0 even when rows are listed. A spec that is not suspect by a row prints "no changed rows" and exits 0. Print each text with spaces collapsed to one line.

## Done when
`bun test test/history.test.ts`

## Out of scope
Deciding whether the spec still fits: an agent does it (D-49 LD-2), and the owner confirms. Storing any text on the Approval line.

## Open questions
None.
