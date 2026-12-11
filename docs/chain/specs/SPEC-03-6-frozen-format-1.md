# SPEC-03-6: Freeze format 1

Status: Approved (2026-12-10)
Approval: content MKukJbm5St1K; rows ../frd/FRD-03-formats-migrate-cli.md FR-CHAIN-03-11=Xtdm78U-ct1p,FR-CHAIN-03-12=qXoDNd4RoWT2,RULE-5=h5WaNG3GJr2I,EX-17=yj9xWrRYwtLH,EX-18=zQ9PDP-zJT2M
Rests on: ../frd/FRD-03-formats-migrate-cli.md
Blocked by: none

## Summary

The Larder example as released in 0.3.0, frozen with no pin, must pass today's checks with warnings only.

Last change: 2026-11-20, first draft

## Rows

| EX-17 | RULE-5 | positive | The Larder example as released in 0.3.0, frozen with no pin | today's checks run on it | they pass, with warnings only |
| EX-18 | RULE-5 | negative | A format 2 rule is changed to fail under format 1 | the tests run | the frozen example's test fails |

## Files
| Path | Create or change | Holds |
|---|---|---|
| `test/fixtures/format-1/` | Create | `examples/larder` from tag v0.3.0, exactly, with no .scriptorium folder |

## Reuses
Nothing to reuse: the fixture is a byte copy of the example project at tag v0.3.0, made by git archive, with no code of its own.

## Tests first
EX-17, EX-18, written before the code; each test carries a covers tag with the slice, FRD and id.

## Build
Copy with `git archive v0.3.0 examples/larder`; a test runs status, the spec checks, the lint and the scan on it and expects exit 0.

## Done when
`bun test test/frozen-formats.test.ts`

## Out of scope
A fixture for format 2, written when format 3 ships.

## Open questions
None.
