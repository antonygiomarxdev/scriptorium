# SPEC-14-1: One list of the test files of a project

Status: Approved (2026-12-04)
Approval: content 20tS68mQLTso; rows ../frd/FRD-14-where-tests-live.md FR-CHAIN-14-1=g5kLfTbQZfFZ,RULE-1=SbfjiiqhJyyz,EX-1=bTLUDd2Z0Plr,EX-2=uPkhp7F2cPxk,EX-3=6eo1zrLRYRRV,EX-4=CLU7I8jrdWKe
Rests on: ../frd/FRD-14-where-tests-live.md
Blocked by: none

## Summary

A new `testFiles(root)` returns the project's test files: what git lists, tracked or not ignored, that `isTest` accepts at any depth, or the same by a walk where there is no git repository. The tag scan reads a file as well as a folder, so the list can be handed to it. It answers REQ-47 LD-1 (D-56) and is the first of six specs.

Last change: 2026-12-04, first draft

One spec is one agent run: at most 80 lines, 3 files and one done command. Too big: split it into another spec, never add context. A spec decides nothing new.

## Rows

| EX-1 | RULE-1 | positive | Tracked files apps/x/test/a.test.ts, packages/y/src/b.spec.ts, test/c.test.ts and src/app.ts | the list is asked for | it holds the first three and not src/app.ts |
| EX-2 | RULE-1 | boundary | A file node_modules/p/test/d.test.ts that .gitignore leaves out | the list is asked for | it does not hold it |
| EX-3 | RULE-1 | boundary | A test file test/e.test.ts just created, not added to git and not ignored | the list is asked for | it holds it |
| EX-4 | RULE-1 | boundary | A folder that is not a git repository, with test/a.test.ts and node_modules/p/x.test.ts | the list is asked for | it holds test/a.test.ts and not the other |

## Files
| Path | Create or change | Holds |
|---|---|---|
| `scripts/testfiles.ts` | Create | `testFiles(root, wide = true)`: the paths, with forward slashes and sorted, of the test files; `wide = false` gives only the files under the root `test/` and `tests/` (EX-1, EX-2, EX-3, EX-4) |
| `scripts/trace.ts` | Change | `walk` takes a file path as well as a folder, so `scanTags` and `scanProperty` read a list of files (EX-1) |
| `test/testfiles.test.ts` | Create | One test per row above, each on a repository or a plain folder made in a temporary folder (EX-1, EX-2, EX-3, EX-4) |

## Reuses
- `scripts/paths.ts` `isTest`, `toPosix`: the test-file rule and the path form.
- `scripts/trace.ts` `walk`, `scanTags`: the scan; only `walk` learns to take a file.
- Precedent: `scripts/pre-commit.ts` reads staged files from git the same way.

## Tests first
EX-1, EX-2, EX-3, EX-4, written before the code, without it in view. Each fails before the build because `scripts/testfiles.ts` does not exist.

## Build
Wide: run `git ls-files --cached --others --exclude-standard` in the root; keep each path that `isTest` accepts and that exists on disk; if git fails because the root is not a repository, walk the root skipping `node_modules` and `.git` and keep the same. Narrow: walk `test` and `tests` of the root. Return `join(root, path)` with forward slashes, sorted. In `walk`, when the path is a file, push it and return.

## Done when
`bun test test/testfiles.test.ts`

## Out of scope
Any caller of the list: the gate (SPEC-14-2), trace and the graph (SPEC-14-3, SPEC-14-4), the hook and migrate (SPEC-14-5, SPEC-14-6). A configured list of folders (D-56).

## Open questions
None.
