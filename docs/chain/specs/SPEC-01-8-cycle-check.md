# SPEC-01-8: A cycle of parents fails

Status: Approved (2026-12-04)
Approval: content cxhgpzfXSvm8; rows ../frd/FRD-01-drift-trace-history.md FR-CHAIN-01-25=z_e6pnkQz1eo,FR-CHAIN-01-26=hCUGWi7Rjnxw,FR-CHAIN-01-27=O8k--HuPH5FX,RULE-14=IXWrAZt2CiFb,EX-52=cB2FkzqWzCZT,EX-53=9RILtHTeFuI5
Rests on: ../frd/FRD-01-drift-trace-history.md
Blocked by: none

## Summary

Status finds a cycle in the rests-on edges of the graph and fails it, naming the documents on it; under a pin before format 6 it is a warning. No chain has a cycle today, because the kinds a spec may rest on rule it out; this states the property. It answers REQ-46 LD-3 (D-52), after SPEC-01-7.

Last change: 2026-12-04, first draft

One spec is one agent run: at most 80 lines, 3 files and one done command. Too big: split it into another spec, never add context. A spec decides nothing new.

## Rows

| EX-52 | RULE-14 | negative | Two TPs each name the other as the document they rest on | status runs | it fails and names both on the cycle |
| EX-53 | RULE-14 | boundary | The same, and the project is pinned to a format before 6 | status runs | it passes and prints the failure as a warning |

## Files
| Path | Create or change | Holds |
|---|---|---|
| `scripts/graph.ts` | Change | `cycles(g)`: a depth-first search over restsOn edges returning each cycle as a list of document ids (EX-52, EX-53) |
| `scripts/check.ts` | Change | In the `status` command, one failure per cycle tagged `[format 6]` and passed through `gate` (EX-52, EX-53) |
| `test/graph.test.ts` | Change | The EX-52 and EX-53 tests, on a fixture of two TPs that rest on each other (EX-52, EX-53) |

## Reuses
- `scripts/graph.ts` `buildGraph`: the restsOn edges of SPEC-01-4.
- `scripts/format.ts` `gate`: tags a failure `[format 6]` so a lower pin sees a warning (EX-53).
- Precedent: SPEC-01-2-untagged-fails-once-built.md, a failure that rides the pending format 6.

## Tests first
EX-52, EX-53, written before the code, without it in view. EX-52 fails before the build because status passes the fixture.

## Build
`cycles(g)` follows restsOn edges from each document with a visited and an in-progress set, and returns the documents from the repeated one back to it. Status adds `[format 6] cycle: <a>, <b>, <a>` per cycle. Under a pin before format 6 it is a warning (D-53).

## Done when
`bun test test/graph.test.ts`

## Out of scope
Cycles through other edges. The orphans and the impact queries (SPEC-01-7).

## Open questions
None.
