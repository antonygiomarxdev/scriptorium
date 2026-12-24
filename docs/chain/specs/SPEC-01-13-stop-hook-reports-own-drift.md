# SPEC-01-13: The Stop hook reports drift only for the session's own documents

Status: Approved (2026-12-19)
Approval: content AKwKqp3kaXtn; rows ../frd/FRD-01-drift-trace-history.md FR-CHAIN-01-30=ol5emSyiEI_R,RULE-17=-Q_7bLfv7-cz,EX-65=sncXMXK_DtXC,EX-66=VOL3vbxI1Blx,EX-67=BeWs9VKKwDgt
Rests on: ../frd/FRD-01-drift-trace-history.md
Fix of: REQ-60
Blocked by: none

## Summary

One run: the Stop hook keeps a drift failure from `status` only when the document differs from `HEAD` in the working tree, or rests on a document that does. A stale approval nobody touched no longer stops a session. Every other failure of `status` still stops it, and the pre-commit gate and CI are unchanged. It answers issue 61 and REQ-60 (D-67).

Last change: 2026-12-18, first draft

One spec is one agent run: at most 80 lines, 3 files and one done command. Too big: split it into another spec, never add context. A spec decides nothing new.

## Rows
Quoted from: ../frd/FRD-01-drift-trace-history.md
| FR-CHAIN-01-30 | WHEN | WHEN the Stop hook checks the chain status, the system shall report a drift failure only for a document that differs from HEAD in the working tree and for a document that rests on one, and shall report every other failure of status as before. |
| RULE-17 | A session is stopped for the drift of its own work: a document it changed, or one that rests on a document it changed. A stale document nobody changed never stops it; any other failure of status still does. | FR-CHAIN-01-30 |
| EX-65 | RULE-17 | negative | An approved spec fails drift, nobody changed it in the working tree, and the session edited only an unrelated request | the Stop hook runs | it exits 0 and reports nothing about that spec |
| EX-66 | RULE-17 | positive | An approved FRD is edited in the working tree and an approved spec that rests on it was not edited | the Stop hook runs | it exits 2 and names the spec as suspect because its parent changed |
| EX-67 | RULE-17 | boundary | An approved document holds an open question and nobody changed it | the Stop hook runs | it exits 2, because that is a failure of status that is not drift |

## Files
| Path | Create or change | Holds |
|---|---|---|
| `scripts/hook-doc-check.ts` | Change | `ownWork`, which drops a drift failure of an unchanged document, and `runChanged` runs the status failures through it (FR-CHAIN-01-30) |
| `test/hooks.test.ts` | Change | The EX-65, EX-66 and EX-67 tests, a unit test of `ownWork` and a seeded property test |
| `.changeset/stop-hook-own-drift.md` | Create | A patch changeset: the Stop hook no longer stops a session for a stale document it did not change |

## Reuses
- `scripts/hook-doc-check.ts` `changedDocs`, `runStatus`, `runChanged`: the changed list and the status run already exist; this only filters their result.
- Precedent: SPEC-03-7-stop-hook-pin.md, the other change to the Stop hook, and the stop-hook tests in `test/hooks.test.ts`.

## Tests first
FR-CHAIN-01-30, RULE-17, EX-65, EX-66 and EX-67, written before the code. `ownWork(root, fails, changed)` takes the FAIL lines of `status` and the changed paths under `docs/`, and returns the lines to keep. Unit test, tagged `// covers: chain/FRD-01/RULE-17`, with root `process.cwd()`, the specs SA `docs/chain/specs/SPEC-01-8-cycle-check.md` and SB `docs/chain/specs/SPEC-01-9-warn-what-rested-on-a-row.md`, and the parents FX `docs/chain/frd/FRD-15-spec-blockers.md` and FY `docs/chain/frd/FRD-16-rules-wait-for-own-format.md`. A suspect line names its parent relative to the spec folder (up one folder, then into frd). Lines for SA: BODY `FAIL <SA>: body changed since approval: approve it again`; SUSPECT `FAIL <SA>: suspect: <FX relative> changed since approval: clear or approve it again`; ROW the same with `#EX-65` after the parent; GONE the same with `<FX relative> is missing since approval`; plus OTHER `FAIL docs/PRODUCT.md: an approved document holds an open question`. With `changed` empty it keeps only GONE and OTHER; with SA changed it keeps all five; with only FX changed it keeps SUSPECT, ROW, GONE, OTHER; with only FY changed it keeps GONE and OTHER. Property test, `// property: chain/FRD-01/EX-65`: 100 seeded iterations pick a random subset of SA, SB and FX as changed, build BODY, SUSPECT and ROW lines for both specs against FX, and expect exactly what the sentence of RULE-17 keeps. EX-65 and EX-66 run the real hook (`// covers: chain/FRD-01/EX-65`, `// covers: chain/FRD-01/EX-66`) in a temp git project with an approved PRODUCT and an approved PRD (made with `approve` from `scripts/drift.ts`), committed. EX-65: edit the PRD body and commit it, so the PRD is stale and the tree is clean, then add a valid new request file under `docs/requests/`; the hook exits 0 and stderr does not name the PRD. EX-66: edit only the PRODUCT file in the working tree; the hook exits 2 and stderr names the PRD as suspect. EX-67 is the existing test of an approved document holding an open question: add the tag `// covers: chain/FRD-01/EX-67` above it, no other change.

## Build
In `scripts/hook-doc-check.ts` add and export `ownWork(root, fails, changed)`. Make a set of `resolve(root, f)` for each changed path. Keep a line that does not match `^FAIL (.+?): (?:body changed since approval|suspect: (\S+?)(?:#\S+)? (changed|is missing) since approval)`. For a match, resolve its first group against `root`: keep the line when that path is in the set; for a suspect line keep it also when `is missing` was matched, or when the parent path, resolved against that document's folder, is in the set. `runChanged` returns the per-document failures and `ownWork(root, runStatus(root), changed)`, with `changed` read once from `changedDocs`. `runStatus` and the pre-commit gate do not change.

## Done when
`bun test test/hooks.test.ts`

## Out of scope
A change to the message, to `runStatus`, to the pre-commit gate or to CI; a deleted document does not count as changed.

## Open questions
None.
