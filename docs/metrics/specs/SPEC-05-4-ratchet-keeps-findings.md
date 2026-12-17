# SPEC-05-4: A ratchet keeps its cause's open findings in the log

Status: Approved (2026-12-17)
Approval: content DjYk6_z2LI7Y; rows ../frd/FRD-05-preventions-beyond-commands.md FR-METRICS-05-8=uu6G1GwCiqRb,RULE-4=qGVRbVr5hE8e,EX-16=zub4fDZecuNG,EX-17=0cMpiiBLeV_U
Rests on: ../frd/FRD-05-preventions-beyond-commands.md
Fix of: REQ-54
Blocked by: none

## Summary

The rework check passes a cause whose proven prevention is a ratchet whatever its open findings, keeps them in the log, and status prints "C-n ratchet (N findings): CHECK-x" as a note.

Last change: 2026-12-16, first draft

## Rows
Quoted from: ../frd/FRD-05-preventions-beyond-commands.md
| EX-16 | RULE-4 | positive | C-15 names CHECK-3, a checks row of Kind ratchet with a command, a replay and the Baseline file docs/metrics/paths-baseline.txt holding 584, and C-15 has 2 open findings | status runs | it passes and prints "C-15 ratchet (2 findings): CHECK-3" |
| EX-17 | RULE-4 | negative | C-15 names a ratchet whose Baseline file docs/metrics/paths-baseline.txt does not exist, and C-15 has 2 open findings | status runs | it fails with "C-15: ratchet CHECK-3: docs/metrics/paths-baseline.txt does not exist" |

## Files
| Path | Create or change | Holds |
|---|---|---|
| `scripts/rework.ts` | Change | `reworkFails` skips DT-4 and DT-5 for a proven ratchet; `reworkNotes` prints the open findings of a ratchet cause as "C-n ratchet (N findings): CHECK-x" (EX-16, EX-17) |
| `test/rework.test.ts` | Change | The EX-16 and EX-17 tests and DT-6; the DT-5 test no longer includes a ratchet; EX-16 carries the property tag |
| `.changeset/ratchet-keeps-findings.md` | Create | A patch changeset: a ratchet prevention keeps its cause's open findings |

## Reuses
- `scripts/rework.ts` `reworkFails`: the per-cause check this change narrows for ratchets.
- `scripts/rework.ts` `reworkNotes`: the notes status prints for open causes.
- `test/rework.test.ts` `checksBase`: the checks table fixture with a Kind and Baseline column.
- Precedent: SPEC-05-3-ratchet-baseline.md.

## Tests first
EX-16, EX-17 written before the code, through the existing rework fixture; each carries its covers tag, and EX-16 a property tag. A second test of the ratchet note covers the same rows.

## Build
A ratchet whose checks row exists, has a replay and holds a readable Baseline file is proven; `reworkFails` passes it before FRD-01 DT-4 and DT-5 run. `reworkNotes` adds one line for such a cause: its id, " ratchet (", its count, " findings): " and the checks id.

## Done when
`bun test test/rework.test.ts --timeout 120000`

## Out of scope
Comparing the count with the Baseline number; the ratchet command itself, which the project writes.

## Open questions
None.
