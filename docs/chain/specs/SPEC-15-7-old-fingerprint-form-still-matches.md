# SPEC-15-7: A spec approved before the Blocked by change still passes drift

Status: Approved (2026-12-18)
Approval: content LRWFvROFt1MA; rows ../frd/FRD-15-spec-blockers.md FR-CHAIN-15-4=i1VM13AXkZUG,RULE-3=N5RPuWH0c0iq,EX-24=7uOkDID19JK5
Rests on: ../frd/FRD-15-spec-blockers.md
Fix of: REQ-59
Blocked by: none

## Summary

One run: `same` in `scripts/drift.ts` also accepts the fingerprint form used just before SPEC-15-1 (the current rules with the `Blocked by:` line kept), so an unedited spec approved in that window passes drift with no message. A spec whose body really changed still fails. It answers issue 61 and REQ-59 (D-67).

Last change: 2026-12-18, first draft

One spec is one agent run: at most 80 lines, 3 files and one done command. Too big: split it into another spec, never add context. A spec decides nothing new.

## Rows
Quoted from: ../frd/FRD-15-spec-blockers.md
| FR-CHAIN-15-4 | always | The "Blocked by:" line shall be left out of the fingerprint of a document, as the "Links:" line is, so adding or changing it makes no approved spec fail. |
| RULE-3 | The line is scheduling, not content: it changes no fingerprint. | FR-CHAIN-15-4 |
| EX-24 | RULE-3 | boundary | An approved spec whose stored fingerprint was taken before FR-CHAIN-15-4, with its "Blocked by:" line inside, and the file is unchanged | status runs | the spec still passes and nothing is suspect |

## Files
| Path | Create or change | Holds |
|---|---|---|
| `scripts/drift.ts` | Change | `fingerprintV2`, the form before SPEC-15-1, and `same` accepts it besides the current form and V1 (EX-24) |
| `test/drift.test.ts` | Change | The EX-24 test with a literal old token, a changed-body test that still fails, and a seeded property test (EX-24) |
| `.changeset/old-fingerprint-form.md` | Create | A patch changeset: a spec approved before the Blocked by change no longer fails drift |

## Reuses
- `scripts/drift.ts` `normalize`, `normalizeV1`, `fingerprintV1`, `same`: the V1 form was kept the same way, and this adds the form between V1 and now.
- Precedent: SPEC-15-1-fingerprint-ignores-blocked-by.md and the EX-13, EX-14 tests in `test/drift.test.ts`.

## Tests first
FR-CHAIN-15-4, RULE-3 and EX-24 (the rule and the row are proved by the EX-24 tests), written before the code, without it in view, each tagged `// covers: chain/FRD-15/EX-24`. Test 1: the text `T` below has the token `vq_d5K-WTxl0`, taken with the code from before SPEC-15-1 (the stored token of an old approval); `same("vq_d5K-WTxl0", T)` is true and `fingerprint(T)` is `7styvQHi01oz`. `T` is `"# SPEC-9-1: A\n\nStatus: Approved (2026-11-22)\nRests on: none\nBlocked by: none\n\n## Summary\n\nOne run.\n\n## Build\nDo it.\n"`. Test 2: the same text with the word `Do` changed to `Dont` gives false. Test 3, tagged `// property: chain/FRD-15/EX-24`: a loop of 100 inputs from a seeded generator that adds random extra spaces, blank lines and CRLF to `T`, each time `same("vq_d5K-WTxl0", text)` is true. Test 1 fails before the build.

## Build
In `scripts/drift.ts`, `normalize` already is the V1 rules plus the collapse of spaces, blank lines and table separators, with the `Blocked by:` line removed first. Move that second part into one function that takes the text, and make `fingerprintV2` hash it without removing the line. `normalize` keeps removing the line, then calls the same function. `same` returns true for the current form, V2 or V1. `normalizeV1` and the current `fingerprint` do not change.

## Done when
`bun test test/drift.test.ts`

## Out of scope
A new warning message, `approve --restamp`, a version in the token, the Stop hook (REQ-60).

## Open questions
None.
