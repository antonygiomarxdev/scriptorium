# REQ-47: One definition of where the tests are

Status: Accepted

## Summary

The edit gate and trace read `covers:` tags only from `test/` (and `tests/`) at the project root. In a monorepo the tests sit in `apps/*/test` and `packages/*/test`, so their tags are invisible: the gate refuses a file with "write the tests first" although the tests exist, and trace passes while seeing none of them. Asked: one shared definition of where the tests are, used by the gate, trace, the graph and the hooks.

Last change: 2026-12-04, accepted by the owner with the recommendations (D-56)

## Who asked and when
The maintainer, 2026-12-04, in GitHub issue #32, from a private monorepo that adopted Scriptorium. Seen at 0.10.1 and 0.12.0.

## What they said
> (Paraphrased.) The gate already treats `apps/<name>/test` as tests, but it does not read their tags. A file whose spec quotes example rows is refused with "write the tests first" even though the tagged test exists. Trace with no folder arguments passes while seeing no tags. There should be one definition of where the tests are.

## The problem behind it
Five places each decide where tests live, and none shares the answer:
- `scripts/gate.ts:31`, `untested()`, scans `test` and `tests` joined to the root.
- `scripts/check.ts:825`, `trace`, defaults to `root/test` only.
- `scripts/check.ts:777`, `:837` and `:854`, the graph for status, impact and independent specs, is built with `[root/test]`.
- `scripts/hook-doc-check.ts:123`, `runTrace`, runs only when `root/test` exists; its comment marks this as a shortcut.
- `scripts/migrate.ts:59` reads `root/test` for the coverage scan.

Meanwhile `scripts/paths.ts:10`, `isTest`, already accepts any `test/`, `tests/` or `__tests__/` folder and any `.test.` or `.spec.` file at any depth, and the gate's `exempt()` (`scripts/gate.ts:12`) and the changeset rule use it. So a nested test file may be edited freely, but its tags are never read.

Effects in the monorepo: a code file whose only approved spec rests on an FRD and quotes example, table, state or invariant rows is refused; a file whose specs quote no such row passes, so the gap can stay hidden; and trace passes with none of the tags seen: about 700 tags sit under the nested folders and none under the root.

## Evidence
One project, one report. A prototype that only widened the gate's folder list made the refused file pass. Not measured: how many other projects keep tests outside the root `test/`.

## Decision
Accepted, owner 2026-12-04, D-56, with the recommendations below. Built as FRD-14 and its specs.
- LD-1: option A. One function gives the test files of a project, and the gate, trace, the graph and the hooks all call it. Option A, no configuration: the tracked files that `isTest` accepts. Option B: a `testDirs` list of globs in `.scriptorium/config.json`, defaulting to today's folders. Recommend A: `isTest` already is the project's definition of a test for the gate and the changeset rule, and a second list would let the two disagree. Its cost is that a test the pattern does not match is not seen; B is the answer if an owner needs that, and can be added later without breaking A. A reads tracked files, so `node_modules` and build output are left out.
- LD-2: the gate widens at once, because reading more tags only removes refusals; trace, the graph's warning and the coverage scan widen with the next format (6), because tags never read before can start to fail as dead tags or uncovered rows. Below that format a tag newly seen only in a nested folder is a warning that passes, as for other new failures.
- LD-3: acceptance, from the issue. A tagged test in a nested test folder unlocks its file in the gate. `trace` with no arguments reads the same files as the gate. A project with only a root `test/` behaves as today, with identical output.

Related: [REQ-46](REQ-46-chain-as-one-graph.md), whose graph takes the test folders as an argument.
