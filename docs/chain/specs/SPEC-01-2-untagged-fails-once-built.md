# SPEC-01-2: An untagged example fails once every spec is built

Status: Approved (2026-12-03)
Approval: content Bu6RhXznmBfh; rows ../frd/FRD-01-drift-trace-history.md FR-CHAIN-01-1=o_3W446UVQQS,FR-CHAIN-01-9=tvf1N4D3D2Wu,FR-CHAIN-01-10=9xtBAbQxX9C6,FR-CHAIN-01-11=qQa1Sg2R_pRP,FR-CHAIN-01-14=tKioj7L-0-Vq,FR-CHAIN-01-19=xmNKM63nYzyy,FR-CHAIN-01-21=Rh1PKNT8QgiW,RULE-1=IyEpvEsY5WjE,RULE-6=yQj0_insS62x,EX-1=x1YFAtpY1-mM,EX-2=DIAZthQ10MAn,EX-3=mNcmPIMbYrM9,EX-35=Gai8seXgTm75,EX-36=1hyhCVDb88pT,EX-37=iI5QoVzd0A2k,EX-38=yeoz91Wc7TyL,EX-41=8iq-yOR8CWov,DT-1=GDwNzutFppxl
Rests on: ../frd/FRD-01-drift-trace-history.md
Blocked by: none

## Summary

The trace scan fails an untagged, unwaived row of an approved FRD as uncovered when at least one approved spec rests on that FRD and every such spec is built, and the failure is a warning under a pin before the format that adds it. It answers REQ-41 and amends D-37 (D-42); the report is SPEC-01-3.

Last change: 2026-12-03, first draft

One spec is one agent run: at most 80 lines, 3 files and one done command. Too big: split it into another spec, never add context. A spec decides nothing new.

## Rows

| EX-35 | RULE-6 | negative | Approved FRD-01 defines EX-1, EX-2 and EX-3, one approved spec resting on it quotes only EX-1, and a test tags EX-1 | the scan runs | it fails with "uncovered: FRD-01/EX-2" and with "uncovered: FRD-01/EX-3", and prints no note for either |
| EX-36 | RULE-6 | boundary | The same FRD and spec, and a second approved spec resting on FRD-01 quotes EX-2 and no test tags EX-2 | the scan runs | it passes with a note "pending: FRD-01/EX-2" and a note "pending: FRD-01/EX-3", because not every spec is built |
| EX-37 | RULE-6 | boundary | The same as EX-35, and FRD-01's Coverage waivers list holds "uncovered: EX-3 needs a real clock" | the scan runs | it fails with "uncovered: FRD-01/EX-2" and not for EX-3 |
| EX-38 | RULE-6 | boundary | The same as EX-35, with DT-1 defined by FRD-01 and tagged by no test | the scan runs | it notes "untagged: FRD-01/DT-1" and does not fail it |
| EX-41 | RULE-6 | boundary | The same as EX-35, and the project is pinned to a format before 6, the one that adds the rule of FR-CHAIN-01-19 | the scan runs | it passes and prints the two failures as warnings |

## Files
| Path | Create or change | Holds |
|---|---|---|
| `scripts/trace.ts` | Change | In `traceFails`, an approved FRD with at least one Approved, non-superseded quoting spec, all of them built, fails each of its untagged, unwaived non-DT rows as `[format N] uncovered: ...` with no pending note (EX-35, EX-36, EX-37, EX-38, EX-41) |
| `test/trace.test.ts` | Change | The EX-35, EX-36, EX-37, EX-38 and EX-41 tests (EX-35, EX-36, EX-37, EX-38, EX-41) |

## Reuses
- `scripts/trace.ts` `traceFails`: the started test (`specs.some(...)`) and the `[format 2] uncovered:` message already exist; the new case adds a second way to reach the same failure.
- `scripts/format.ts` `gate`: tags a failure `[format N]` so a lower pin sees a warning (EX-41).
- `test/trace.test.ts` `run`: the fixture helper the existing pending tests use.
- Precedent: SPEC-01-1-approve-local-day.md, a small spec on this FRD.

## Tests first
EX-35, EX-36, EX-37, EX-38, EX-41, written before the code, without it in view. EX-35 fails before the build because the scan prints notes and passes.

## Build
A spec is built for this scan when every row it quotes has a tag in the tests the scan reads; `quotingSpecs` already gives each spec its ids and `hit` the tags. For an approved, non-superseded FRD, collect its Approved, non-superseded quoting specs; when there is at least one and each is built, an untagged non-DT row without a waiver is `[format N] uncovered: <where>` and gets no note. N is 6, the format that carries it, still unreleased (owner, 2026-12-03). Otherwise the D-37 rule stands unchanged.

## Done when
`bun test test/trace.test.ts`

## Out of scope
The report (SPEC-01-3). A "slice marked built" marker: the owner decided on 2026-12-03 that none exists and only the computed built state counts (D-42 amends D-37 with that). Reading git to ask whether a tag is committed on the default branch: the owner decided that built, for trace, means every quoted row is tagged in the scanned test files; trace only reads files, and status checks the commit (FRD-02 FR-CHAIN-02-12). Quoting EX rows in specs (LD-2 of REQ-41, rejected).

## Open questions
None.
