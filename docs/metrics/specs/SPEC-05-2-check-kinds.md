# SPEC-05-2: A prevention's checks row has a kind

Status: Approved (2026-12-17)
Approval: content HwF0Ox3zY26D; rows ../frd/FRD-05-preventions-beyond-commands.md FR-METRICS-05-1=AjR4tKRhaaLd,FR-METRICS-05-2=OpwmVTaszKAy,FR-METRICS-05-3=j0gqzH1fkP7v,RULE-1=9jPGl9Kg1M10,EX-2=IYfzygm9xD5C,EX-3=B2HRTzsygxnB,EX-4=0rMo7qWuMUbQ,EX-7=ULap6Ww66sEi,DT-4=MPOq-VUxxXeQ,DT-5=-FNEGhlGUs3D,DT-6=FKDcHejqxD0B
Rests on: ../frd/FRD-05-preventions-beyond-commands.md
Blocked by: SPEC-05-1

## Summary

The checks table may have a Kind column: command, gate, hook or ratchet. A prevention naming a row of another kind fails; a table with no Kind column reads every row as a command, so a checks table written before this spec gives the same verdicts. A gate or hook row is proven like a command: a command and a replay. It answers REQ-48 LD-1 (D-58), after SPEC-05-1.

Last change: 2026-12-10, first draft

One spec is one agent run: at most 80 lines, 3 files and one done command. Too big: split it into another spec, never add context. A spec decides nothing new.

## Rows

| EX-2 | RULE-1 | positive | C-3 names CHECK-4, a checks row of Kind gate with a command and a replay, and C-3 has no open finding | status runs | it passes |
| EX-3 | RULE-1 | boundary | The checks table has no Kind column, and C-3 names CHECK-4, which has a command and a replay | status runs | it passes, reading CHECK-4 as a command |
| EX-4 | RULE-1 | negative | C-3 names CHECK-4, whose Kind is "review" | status runs | it fails with "C-3: prevention CHECK-4 has kind review, not command, gate, hook or ratchet" |
| EX-7 | RULE-1 | negative | C-3 names CHECK-4, of Kind hook, with a command and no replay | status runs | it fails with "C-3: prevention CHECK-4 has no replay" |
| DT-5 | a proven checks row of kind command, gate or hook | any | As FRD-01 DT-4 to DT-6 |

## Files
| Path | Create or change | Holds |
|---|---|---|
| `scripts/rework.ts` | Change | `checkRows` (line 34) returns, per id, `{ replay, kind, baseline }` read through the header row; `reworkFails` (lines 73 to 76) fails an unknown kind before the replay test (EX-2, EX-3, EX-4, EX-7, DT-5) |
| `test/rework.test.ts` | Change | One test per row above; a `checksKind(...rows)` fixture with the header `| ID | Prevents | Kind | Command | Replay |` beside the existing `checks` (all rows) |
| `.changeset/rework-check-kinds.md` | Create | A minor changeset: a prevention may be a command, a gate, a hook or a ratchet |

## Reuses
- `scripts/rework.ts` `checkRows`: the header-row reading of the Replay column at line 49; the same `c.indexOf("Kind")` and `c.indexOf("Baseline")` give the new columns.
- `scripts/lint-docs.ts` `cells`: the cell split, already imported.
- Precedent: SPEC-05-1-judgment-prevention.md, the change before this one in the same function.

## Tests first
EX-2, EX-3, EX-4, EX-7, DT-5, written before the code, without it in view. EX-4 fails before the build because the kind is not read and the row passes as proven; EX-2, EX-3, EX-7 and DT-5 pass before and after: a gate row is proven as a command is, and the old messages stay.

## Build
`type CheckRow = { replay: string; kind: string; baseline: string };`. In `checkRows`, keep `at` for Replay and add `kindAt = c.indexOf("Kind")` and `baseAt = c.indexOf("Baseline")` on the header; for a row, `kind = kindAt < 0 ? "command" : (c[kindAt] ?? "").trim().toLowerCase() || "command"`, `baseline = baseAt < 0 ? "" : (c[baseAt] ?? "").replace(/`/g, "").trim()`. In `reworkFails`, after the `does not exist` test: `else if (!["command", "gate", "hook", "ratchet"].includes(check.kind)) fails.push(c.id + ": prevention " + c.prevention + " has kind " + check.kind + ", not command, gate, hook or ratchet")`, then the replay test reads `check.replay`. Every other line stays.

## Done when
`bun test test/rework.test.ts`

## Out of scope
The baseline of a ratchet (SPEC-05-3). Running any check's command: status never runs one.

## Open questions
None.
