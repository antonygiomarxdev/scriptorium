# SPEC-05-3: A ratchet names a baseline that holds a number

Status: Approved (2026-12-10)
Approval: content q1pNLUZeie3N; rows ../frd/FRD-05-preventions-beyond-commands.md FR-METRICS-05-1=AjR4tKRhaaLd,FR-METRICS-05-2=OpwmVTaszKAy,FR-METRICS-05-3=j0gqzH1fkP7v,FR-METRICS-05-7=Og39uY7bj1ZP,RULE-1=9jPGl9Kg1M10,RULE-3=mvlFzFP8b-aT,EX-1=igWyTfHv3DHL,EX-5=0W22-WdpmKaU,EX-6=YLMLOOdENV3w,EX-14=V5sqYUjn9Ue5,DT-4=MPOq-VUxxXeQ
Rests on: ../frd/FRD-05-preventions-beyond-commands.md
Blocked by: SPEC-05-2

## Summary

A prevention whose checks row is of Kind ratchet must name, in its Baseline cell, a file of the project that holds one whole number, the count the ratchet's own command may never exceed. Status fails a missing file or one that holds anything else; below format 3 the failure is a warning. It answers REQ-48 LD-1 (D-58), after SPEC-05-2.

Last change: 2026-12-10, first draft

One spec is one agent run: at most 80 lines, 3 files and one done command. Too big: split it into another spec, never add context. A spec decides nothing new.

## Rows

| EX-1 | RULE-1 | positive | C-15 names CHECK-3, a checks row of Kind ratchet with a command, a replay and the Baseline file docs/metrics/paths-baseline.txt holding 584, and C-15 has no open finding | status runs | it passes |
| EX-5 | RULE-1 | negative | C-15 names CHECK-3, a ratchet whose Baseline file docs/metrics/paths-baseline.txt does not exist | status runs | it fails with "C-15: ratchet CHECK-3: docs/metrics/paths-baseline.txt does not exist" |
| EX-6 | RULE-1 | negative | The same ratchet, and the file holds "about 584" | status runs | it fails with "C-15: ratchet CHECK-3: docs/metrics/paths-baseline.txt does not hold one whole number" |
| EX-14 | RULE-3 | boundary | The project is pinned to format 2, and C-15 names a ratchet whose Baseline file does not exist | status runs | it passes and prints the failure as a warning |
| DT-4 | a checks row that is missing, has no replay, has an unknown kind, or is a ratchet with no readable baseline | any | Fail: unproven prevention |

## Files
| Path | Create or change | Holds |
|---|---|---|
| `scripts/rework.ts` | Change | In `reworkFails`, after the replay test, a ratchet row's `baseline` path, relative to the project root, must exist and hold one whole number (EX-1, EX-5, EX-6, EX-14, DT-4) |
| `test/rework.test.ts` | Change | One test per row above; EX-14 writes `.scriptorium/config.json` with format 2 and runs `bun scripts/check.ts status <root>` (all rows) |
| `.changeset/rework-ratchet-baseline.md` | Create | A minor changeset: a ratchet prevention names a baseline file |

## Reuses
- `scripts/rework.ts` `checkRows` with `kind` and `baseline` (SPEC-05-2), and the `[format 3]` tag at the end of `reworkFails`.
- `scripts/format.ts` `gate`: a `[format 3]` failure is a warning below format 3, as `check.ts` status already applies it.
- Precedent: SPEC-05-2-check-kinds.md.

## Tests first
EX-1, EX-5, EX-6, EX-14, DT-4, written before the code, without it in view. EX-5, EX-6 and DT-4 fail before the build because the baseline is not read and the ratchet passes as proven; EX-1 and EX-14 pass before and after and hold the passing cases.

## Build
In `reworkFails`, after `else if (!check.replay.trim()) ...` add: `else if (check.kind === "ratchet" && bad(check.baseline)) fails.push(c.id + ": ratchet " + c.prevention + ": " + (check.baseline || "(no Baseline)") + " " + bad(check.baseline))`, where `bad(p)` returns `"does not exist"` when `!p || !existsSync(join(root, p))`, `"does not hold one whole number"` when `!/^\s*\d+\s*$/.test(readFileSync(join(root, p), "utf8"))`, and `""` otherwise. The else branch that follows stays. The message must read exactly as in EX-5 and EX-6.

## Done when
`bun test test/rework.test.ts`

## Out of scope
The ratchet's own command that refuses a rise: it is a project check of its own, written by the project. EX-13 of FRD-05 waits for the rework report verdicts of FRD-04.

## Open questions
None.
