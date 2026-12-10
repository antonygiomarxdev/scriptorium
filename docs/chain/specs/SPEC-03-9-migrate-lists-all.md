# SPEC-03-9: Migrate lists every failure and keeps line endings

Status: Approved (2026-12-10)
Approval: content NLNHjDft1F5c; rows ../frd/FRD-03-formats-migrate-cli.md FR-CHAIN-03-6=nNyWh9SNEtzk,FR-CHAIN-03-7=fyt88YJi2o7h,FR-CHAIN-03-8=u1o7lXmwUCQf,RULE-3=G56z_9ROILvW,EX-21=nZLHJGafZJZC,EX-22=lm4bdhtmdnyx
Rests on: ../frd/FRD-03-formats-migrate-cli.md
Blocked by: none

## Summary

The dry run lists failures of every format 2 rule, lint and coverage included, and a rewrite keeps the file's line endings.

Last change: 2026-11-20, first draft

## Rows

| EX-21 | RULE-3 | positive | A format 1 project whose only format 2 failure is the line "Version: 1.2" in a document | migrate runs without apply | it lists that line among what fails under format 2 |
| EX-22 | RULE-3 | boundary | SPEC-01-x.md has CRLF line endings, no Rests on line, and TP-01-x.md beside it | migrate runs with apply | the Rests on line is written ending in CRLF |

## Files
| Path | Create or change | Holds |
|---|---|---|
| `scripts/migrate.ts` | Change | The plan gathers lint, coverage and spec failures under the next format; rewrites keep CRLF |

## Reuses
- `scripts/lint-docs.ts` `lintDocs`: the lint failures, run with the next pin.
- `scripts/trace.ts` `traceFails`: the coverage failures, run with the next pin.
- Precedent: SPEC-03-4-migrate.md, the plan this widens.

## Tests first
EX-21, EX-22, written by a tester who has not seen the code; each test carries a covers tag with the slice, FRD and id.

## Build
Reuse lintDocs and traceFails with the next pin; do not copy their rules.

## Done when
`bun test test/migrate.test.ts`

## Out of scope
The pre-commit changeset rule, which needs a commit to check.

## Open questions
None.
