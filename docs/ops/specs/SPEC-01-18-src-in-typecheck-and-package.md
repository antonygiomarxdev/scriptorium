# SPEC-01-18: The typecheck and the package see src/

Status: Approved (2026-12-21)
Approval: content ML7JXM7Hahjw; rests on ../../requests/REQ-64-organise-the-code-by-domain.md ijmxt2BgRJpm
Rests on: ../../requests/REQ-64-organise-the-code-by-domain.md
Blocked by: none

## Summary

One run: name `src` in the `include` list of `tsconfig.json`, and in the `files` list of `package.json`, and add a test that reads both. Before this, code placed in `src/` would not be type-checked or listed with the package files. The examples run of CI is SPEC-01-21. It answers REQ-64 SD-3 and TD-8 of the cross-cutting TP.

Last change: 2026-12-21, first draft

One spec is one agent run: at most 80 lines, 3 files and one done command. Too big: split it into another spec, never add context. A spec decides nothing new.

## Rows
- SD-3: the typecheck, the package and the examples run of CI see `src/`: `tsconfig.json` `include`, the `files` list of `package.json` and the folder pattern that starts the examples run in `.github/workflows/ci.yml` name it.

## Files
| Path | Create or change | Holds |
|---|---|---|
| `tsconfig.json` | Change | `include` lists `scripts`, `test` and `src` (SD-3) |
| `package.json` | Change | `files` lists `scripts` and `src` (SD-3) |
| `test/src-root.test.ts` | Create | Two tests that read the two lists (SD-3) |
| `.changeset/src-root.md` | Create | A patch changeset: the typecheck and the package file list now include the `src` folder |

## Reuses
Nothing to reuse: two list edits and one new test.

## Tests first
SD-3: a new `test/src-root.test.ts`, tagged `covers: ops/REQ-64/SD-3`, written first and watched failing. Test 1 reads `tsconfig.json` (parse with `JSON.parse`) and expects `include` to contain `"src"`, `"scripts"` and `"test"`. Test 2 reads `package.json` and expects `files` to contain `"src"` and `"scripts"`. A mutant that removes `"src"` from either list fails the matching test.

## Build
In `tsconfig.json` change `"include": ["scripts", "test"]` to `"include": ["scripts", "src", "test"]`. In `package.json` add `"src"` after `"scripts"` in the `files` array. Then run `bun run format:check`; it must pass. The changeset names `@antonygiomarxdev/scriptorium` with `patch`.

## Done when
`bun test test/src-root.test.ts && bun run typecheck`

## Out of scope
The examples run (SPEC-01-21), the mutation list (SPEC-01-19), the border test (SPEC-01-20), and creating any file under `src/`.

## Open questions
None.
