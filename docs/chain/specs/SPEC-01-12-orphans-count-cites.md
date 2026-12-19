# SPEC-01-12: Orphans count what specs and decisions cite

Status: Approved (2026-12-04)
Approval: content kBMBBKf61Xup; rows ../frd/FRD-01-drift-trace-history.md FR-CHAIN-01-1=o_3W446UVQQS,FR-CHAIN-01-25=z_e6pnkQz1eo,FR-CHAIN-01-26=hCUGWi7Rjnxw,FR-CHAIN-01-27=O8k--HuPH5FX,RULE-1=IyEpvEsY5WjE,RULE-14=IXWrAZt2CiFb,EX-1=x1YFAtpY1-mM,EX-61=GNc6R5_g6zUr,EX-62=Po_ukvMDvNtu,EX-63=VLBSa55e2gae,EX-64=kJvUThfLldeN
Rests on: ../frd/FRD-01-drift-trace-history.md
Blocked by: none

## Summary

The orphans query no longer lists an accepted request that a spec cites or that a row of the decision register names, and it skips superseded FRDs, superseded requests and requests that are not accepted. It answers D-54, after SPEC-01-10.

Last change: 2026-12-04, first draft

One spec is one agent run: at most 80 lines, 3 files and one done command. Too big: split it into another spec, never add context. A spec decides nothing new.

## Rows

| EX-61 | RULE-14 | boundary | An accepted request that no PRD or FRD cites, and an approved spec rests on it | orphans are asked for | it does not list the request |
| EX-62 | RULE-14 | boundary | An accepted request that nothing cites, and a row of the decision register names it | orphans are asked for | it does not list the request |
| EX-63 | RULE-14 | boundary | A superseded FRD defines EX-1, and no spec quotes it | orphans are asked for | it does not list FRD-01 EX-1 |
| EX-64 | RULE-14 | boundary | A request whose status is Open, and nothing cites it | orphans are asked for | it does not list the request |

## Files
| Path | Create or change | Holds |
|---|---|---|
| `scripts/graph.ts` | Change | `cites` edges from a spec's Rests on or link to a request, and from each decision register row that names `REQ-n`; `orphans` leaves out a superseded FRD, a superseded request and a request that is not accepted (EX-61, EX-62, EX-63, EX-64) |
| `test/graph.test.ts` | Change | The EX-61, EX-62, EX-63 and EX-64 tests, each on a small chain in a temporary folder (EX-61, EX-62, EX-63, EX-64) |

## Reuses
- `scripts/graph.ts` `orphans`, `buildGraph`: the listing and the `cites` edges of SPEC-01-7; this widens what makes an edge.
- `scripts/graph.ts` `idOf`: the id of a document, used for the request that a spec rests on.
- Precedent: SPEC-01-7-impact-and-orphans.md, the spec that built `orphans`.

## Tests first
EX-61, EX-62, EX-63, EX-64, written before the code, without it in view. Each fails before the build because the request or row is listed. Two of them, EX-63 and EX-64, killed no mutant before: they are the survivors of the review of task 90.

## Build
In `buildGraph`: a `cites` edge from a spec to the request named by its Rests on line or a link to `REQ-n`, and one edge from the decision register for each `REQ-n` in a row. In `orphans`: skip an FRD whose status is Superseded, a request whose status is Superseded or not Accepted. The rule for ADRs does not change. Existing orphan tests stay.

## Done when
`bun test test/graph.test.ts`

## Out of scope
Other kinds of loose piece (D-53). The text of EX-51, which says "no PRD or FRD cites" and holds as the case where nothing cites; its wording may be aligned at the next amendment of FRD-01.

## Open questions
None.
