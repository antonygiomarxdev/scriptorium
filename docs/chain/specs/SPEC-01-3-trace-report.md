# SPEC-01-3: The trace report

Status: Approved (2026-12-03)
Approval: content VEPXcXcegJS6; rows ../frd/FRD-01-drift-trace-history.md FR-CHAIN-01-1=o_3W446UVQQS,FR-CHAIN-01-20=EH0TvOEr0tgH,RULE-1=IyEpvEsY5WjE,RULE-11=AnHft-SOOtdA,EX-1=x1YFAtpY1-mM,EX-2=DIAZthQ10MAn,EX-3=mNcmPIMbYrM9,EX-39=ZoDbRUS6oAAe,EX-40=2PGsxVZYwVGc
Rests on: ../frd/FRD-01-drift-trace-history.md
Blocked by: none

## Summary

`check.ts trace --report` prints, for each FRD id and test file, the ids that file tags, then for each FRD id the count of rows with no tag and no waiver, and gives the verdict it gives without the flag. It answers REQ-41 (D-42); the new failure is SPEC-01-2.

Last change: 2026-12-03, first draft

One spec is one agent run: at most 80 lines, 3 files and one done command. Too big: split it into another spec, never add context. A spec decides nothing new.

## Rows

| EX-39 | RULE-11 | positive | Approved FRD-01 defines EX-1, EX-2 and EX-3, a.test.ts tags EX-1 and b.test.ts tags EX-2, and nothing waives EX-3 | the trace report is asked for | it prints a line for FRD-01 and a.test.ts naming EX-1, a line for FRD-01 and b.test.ts naming EX-2, and a line "FRD-01: 1 untagged" |
| EX-40 | RULE-11 | boundary | Approved FRD-01 defines EX-1 and EX-2, no test tags either, and one approved spec resting on it quotes EX-1 and EX-2 | the trace report is asked for | it prints the line "FRD-01: 2 untagged" and no test file line, and the exit code is the one the scan gives without the report |

## Files
| Path | Create or change | Holds |
|---|---|---|
| `scripts/trace.ts` | Change | One exported `traceReport(docsRoot, testDirs)` that returns the report lines (EX-39, EX-40) |
| `scripts/check.ts` | Change | In the `trace` command, a `--report` flag that is not read as a test directory and prints those lines before the verdict (EX-39, EX-40) |
| `test/trace.test.ts` | Change | The EX-39 test of the lines and the EX-40 test of the lines and the exit code (EX-39, EX-40) |

## Reuses
- `scripts/trace.ts` `scanTags`, `loadFrds`, `waivers`: the tags, the FRD ids and the waivers the scan already reads.
- `scripts/check.ts` `finish`: prints the verdict and sets the exit code; the report does not touch it (EX-40).
- Precedent: SPEC-01-1-approve-local-day.md, a small spec on this FRD.

## Tests first
EX-39, EX-40, written before the code, without it in view. Both fail before the build because `traceReport` does not exist.

## Build
`traceReport` returns one line per FRD and test file, `<FRD id> <test file>: <ids it tags>`, then one line per approved FRD, `<FRD id>: <n> untagged`, n counting the non-DT rows with no tag and no waiver; superseded FRDs are left out. The command prints them in front of the notes. `--report` is removed from the arguments before the test directories are taken.

## Done when
`bun test test/trace.test.ts`

## Out of scope
The new failure of FR-CHAIN-01-19 (SPEC-01-2). A report in any other form than text lines. Building after SPEC-01-2 is a convenience, not a need: the two touch `scripts/trace.ts` in different places.

## Open questions
None.
