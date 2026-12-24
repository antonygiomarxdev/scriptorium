# SPEC-08-16: The summary check leaves out the Status and Approval lines

Status: Approved (2026-12-19)
Approval: content gc4JkZp_MFE9; rows ../frd/FRD-08-adopted-documents-as-they-are.md FR-CHAIN-08-8=wDrXDbHq1nfA,FR-CHAIN-08-9=4YpAPuqE6E76,FR-CHAIN-08-10=LLCc_AgVVmr0,FR-CHAIN-08-12=f33F7rHhqGyG,FR-CHAIN-08-13=UTCnDkRLXXst,FR-CHAIN-08-14=2DP6mB2__zUE,FR-CHAIN-08-5=T2OuLhKEg2lh,FR-CHAIN-08-6=qy0QhB9uIANW,FR-CHAIN-08-19=YUTfv3uzHyDy,RULE-3=z5kseK0LwB6J,EX-38=GAsP4I7JSYZe,EX-39=XGv8_7nY8EUr
Rests on: ../frd/FRD-08-adopted-documents-as-they-are.md
Fix of: REQ-61
Blocked by: none

## Summary

One run: `split` in `scripts/summary-diff.ts` leaves the first `Status:` line and the first `Approval:` line above the first `##` heading out of the body it compares, as the fingerprint does. Clearing or approving a document, which rewrites only those lines, no longer asks for a waiver line; a changed word in the body still fails. It answers REQ-61 (D-68).

Last change: 2026-12-19, first draft

One spec is one agent run: at most 80 lines, 3 files and one done command. Too big: split it into another spec, never add context. A spec decides nothing new.

## Rows
Quoted from: ../frd/FRD-08-adopted-documents-as-they-are.md
| FR-CHAIN-08-19 | WHEN | WHEN the summary check of a pull request compares a document with its base, it shall leave out the same first "Status:" line and first "Approval:" line above the first "## " heading that the fingerprint leaves out. |
| RULE-3 | Formatting and links are not a change. | FR-CHAIN-08-5, FR-CHAIN-08-6, FR-CHAIN-08-8, FR-CHAIN-08-9, FR-CHAIN-08-10, FR-CHAIN-08-12, FR-CHAIN-08-13, FR-CHAIN-08-14, FR-CHAIN-08-19 |
| EX-38 | RULE-3 | boundary | A pull request changes only the "Approval:" line of an approved spec, as clearing it does, and its Summary is the same | the summary check runs | it passes that spec and asks for no waiver line |
| EX-39 | RULE-3 | negative | A pull request changes one word of the body of the same spec and not its Summary | the summary check runs | it fails that spec and names the waiver line |

## Files
| Path | Create or change | Holds |
|---|---|---|
| `scripts/summary-diff.ts` | Change | `split` drops the first `Status:` and the first `Approval:` line above the first `## ` heading from `body` (FR-CHAIN-08-19) |
| `test/summary-diff.test.ts` | Change | The EX-38 and EX-39 tests and a seeded property test |
| `.changeset/summary-ignores-approval.md` | Create | A patch changeset: clearing a document no longer fails the summary check |

## Reuses
- `scripts/summary-diff.ts` `split` and `staleSummary`: the comparison stays; only the body text it compares changes.
- Precedent: the fingerprint rule of FR-CHAIN-08-14 in `scripts/drift.ts` (`normalize`), which leaves out the same two lines.

## Tests first
FR-CHAIN-08-19, RULE-3, EX-38 and EX-39, written before the code, in `test/summary-diff.test.ts`, each tagged `// covers: chain/FRD-08/EX-38` or `// covers: chain/FRD-08/EX-39`. Let BASE be a spec text with `Status: Approved (2026-12-01)`, an `Approval: content aaa; rests on x bbb` line, a `## Summary` section and a `## Build` section. EX-38: HEAD is BASE with only the Approval line changed to `Approval: content aaa; rests on x ccc`; `staleSummary(BASE, HEAD)` is false. EX-39: HEAD is BASE with one word of the Build section changed and the same Summary; `staleSummary(BASE, HEAD)` is true. Property test, `// property: chain/FRD-08/EX-38`: 100 seeded iterations rewrite the Status and Approval lines of BASE with random dates and tokens and expect `staleSummary` false each time, and rewrite one random word of the Build section and expect true each time.

## Build
In `split`, after the lines are normalized, remove the first line that starts with `Status:` and the first that starts with `Approval:` among the lines above the first line that starts with `## `, from the text that becomes `body`, in both the branch with a Summary and the branch without one. Change nothing else, and do not touch `waived`.

## Done when
`bun test test/summary-diff.test.ts`

## Out of scope
A command that clears a group of specs, a count of the documents a parent change touches, and the `Last change:` line, which already sits in the Summary.

## Open questions
None.
