# REQ-50: The coverage SPEC-03-13 claims

Status: Accepted

## Summary

The closed review of SPEC-03-13 found that its Files row claims test coverage the tests do not give: EX-27 and EX-28 reach the spec command, not `finish`, the unknown-pin check, the `migrate` entry or the first `readFormat` call. The behavior is correct and merged; a future change to `scripts/check.ts` could break it with no test red. This request asks the owner whether to narrow the spec's claims, add the missing tests, or both.

Last change: 2026-12-16, accepted by the owner (D-63)

## Who asked and when
The reviewer of SPEC-03-13 (task 209), 2026-12-12, in the closed review of pull request #38. The lead logged the findings.

## What they said
> The FAIL is on the change's proof: the Files-Holds column says EX-27/EX-28 prove `finish` and the unknown-pin check, and mutant runs show they do not; two clauses have no test at all.

## The problem behind it
The chain asks that every clause of a Files row's "Holds" column map to a row, and that a row's own tests die under a hand mutant. SPEC-03-13's Holds says `finish` (line 776), the unknown-pin check (line 790) and the spec command (line 957) read the project's pin "(EX-27, EX-28)". The two rows only run the spec command, which gates at line 959 before `finish` sees the pin, so reverting `finish` leaves both green. The unknown-pin check, the `migrate` entry of the `project` list and the first `readFormat` call have no test either. The spec's Done when also omits `--timeout 120000`, so on a loaded machine 3 or 4 child-process tests time out at bun's 5 s default.

## Evidence
- Rework rows R-108 to R-112, each with the mutant that survives.
- The `tp` path through `finish` is caught by FRD-09 EX-1 in `test/adopted.test.ts`, which the Holds does not cite; the unknown pin through the command-line tool is caught by FRD-03 EX-24 in `test/cli.test.ts`, but that tool starts the script from the document's project, so it cannot see the direct `check.ts` path.
- Parent-folder runs by the reviewer: a project pinned at 3 checked from a folder pinned at 5 reads 3, and the reverse reads 5, so the behavior itself is right.

## Decision
Accepted, owner 2026-12-16, D-63. (1) SPEC-03-13's Holds cites the test that holds each clause and points at FRD-09 EX-1 and FRD-03 EX-24 where they hold it; (2) the three missing tests are added to `test/check.test.ts`; (3) Done when adds `--timeout 120000`. SPEC-03-13 is re-approved with the new Holds and command.
