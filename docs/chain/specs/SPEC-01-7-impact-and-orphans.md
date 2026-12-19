# SPEC-01-7: Impact of a row, and the orphans

Status: Approved (2026-12-04)
Approval: content EfGpZqANakCx; rows ../frd/FRD-01-drift-trace-history.md FR-CHAIN-01-1=o_3W446UVQQS,FR-CHAIN-01-22=HqBAbTMkdoYw,FR-CHAIN-01-23=FGIUONpOvIIt,FR-CHAIN-01-24=OgN-3EAowqIr,FR-CHAIN-01-25=z_e6pnkQz1eo,FR-CHAIN-01-26=hCUGWi7Rjnxw,FR-CHAIN-01-27=O8k--HuPH5FX,RULE-1=IyEpvEsY5WjE,RULE-12=GHr71KmOD7Kg,RULE-13=_U66CvALVjD9,RULE-14=IXWrAZt2CiFb,EX-1=x1YFAtpY1-mM,EX-2=DIAZthQ10MAn,EX-42=-EZXMJ11swlA,EX-46=rspdiht0NP-p,EX-47=ZOXyKFdZSFUs,EX-48=Idw3NKTJ9jxR,EX-49=6iqX45jBcj-6,EX-50=UsXqVY00CS6I,EX-51=gyboDMDmxEfY
Rests on: ../frd/FRD-01-drift-trace-history.md
Blocked by: none

## Summary

Two commands over the graph: `check.ts impact <doc>#<ID>` lists what reaches a row by reverse edges, and `check.ts orphans` lists the loose pieces and fails nothing. The status command also takes its documents and failures from the graph, so status is a view of it. It answers REQ-46 LD-3 and LD-1 (D-52), after SPEC-01-6.

Last change: 2026-12-04, status reads the graph for docs and fails (task 100); before that first draft

One spec is one agent run: at most 80 lines, 3 files and one done command. Too big: split it into another spec, never add context. A spec decides nothing new.

## Rows

| EX-46 | RULE-13 | positive | The chain of EX-42 | the impact of FRD-01 EX-1 is asked for | it lists the spec, then the test, then scripts/a.ts |
| EX-47 | RULE-13 | boundary | An FRD row that no spec quotes and no test tags | its impact is asked for | it prints "nothing rests on it" and exits 0 |
| EX-48 | RULE-13 | negative | FRD-01 defines no EX-99 | the impact of FRD-01 EX-99 is asked for | it fails and names EX-99 |
| EX-49 | RULE-14 | positive | An approved FRD defines EX-1 and EX-2, and its one spec quotes only EX-1 | orphans are asked for | it lists FRD-01 EX-2 as quoted by no spec and exits 0 |
| EX-50 | RULE-14 | boundary | The same, and the FRD's Coverage waivers list holds "uncovered: EX-2 needs a real clock" | orphans are asked for | it does not list EX-2 |
| EX-51 | RULE-14 | boundary | An ADR that no TP cites, and an accepted request that no PRD or FRD cites | orphans are asked for | it lists each of the two and exits 0 |

## Files
| Path | Create or change | Holds |
|---|---|---|
| `scripts/graph.ts` | Change | `impact(g, id)` walking reverse edges breadth first, `orphans(g)`, and a `cites` edge from a document that names an ADR or a request; `buildGraph` also returns the `fails` of `chainStatus` (EX-46 to EX-51) |
| `scripts/check.ts` | Change | The commands `impact <doc>#<ID> [root]` and `orphans [root]`, printed through `toPosix`; the `status` command takes `docs` and `fails` from the graph (EX-46 to EX-51) |
| `test/graph.test.ts` | Change | The EX-46 to EX-51 tests (EX-46, EX-47, EX-48, EX-49, EX-50, EX-51) |

## Reuses
- `scripts/graph.ts` `buildGraph`: nodes and edges of SPEC-01-4.
- `scripts/trace.ts` `waivers`: the waived ids an orphan listing leaves out.
- `scripts/check.ts` `finish`: sets the exit code; an unknown id fails through it.
- Precedent: SPEC-01-3-trace-report.md, a command that prints lines and a flag in `check.ts`.

## Tests first
EX-46, EX-47, EX-48, EX-49, EX-50, EX-51, written before the code, without it in view. They fail before the build because neither command exists.

## Build
`impact(g, id)` returns the nodes that reach `id` over the reverse of quotes, covers and names edges, nearest first, specs before tests before files; an id with no node is an error naming it. `orphans(g)` returns the rows of approved FRDs with no quoting spec and no waiver, each ADR with no cites edge, each accepted request with no cites edge. Both only print.

Status as a view of the graph (REQ-46 LD-1, left undone by SPEC-01-5): `buildGraph` also returns the `fails` of `chainStatus`, and the `status` command builds the graph once and takes its `docs` and `fails` from it, where SPEC-01-5 left one direct `chainStatus` call. Status output, order and exit code are identical before and after, and the one-walk count of EX-43 (SPEC-01-5) still holds. No new FRD row: EX-43 and the existing status tests guard it, so this spec adds no test row of its own.

## Done when
`bun test test/graph.test.ts`

## Out of scope
A rendered drawing of the graph (REQ-46 LD-3). The cycle check (SPEC-01-8). Other kinds of loose piece (D-53).

## Open questions
None.
