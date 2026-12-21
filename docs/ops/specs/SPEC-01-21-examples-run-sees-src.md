# SPEC-01-21: The examples run of CI starts on a change in src/

Status: Approved (2026-12-21)
Approval: content mnzvbXAdkU0k; rests on ../../requests/REQ-64-organise-the-code-by-domain.md ijmxt2BgRJpm
Rests on: ../../requests/REQ-64-organise-the-code-by-domain.md
Blocked by: none

## Summary

One run: the pattern in the `diff` step of `ci.yml` that decides whether the examples run starts also matches `src/`, and a test reads it. Before this, a change only under `src/` would skip the examples run that a change under `scripts/` starts. It answers REQ-64 SD-3.

Last change: 2026-12-21, first draft

One spec is one agent run: at most 80 lines, 3 files and one done command. Too big: split it into another spec, never add context. A spec decides nothing new.

## Rows
- SD-3: the typecheck, the package and the examples run of CI see `src/`: `tsconfig.json` `include`, the `files` list of `package.json` and the folder pattern that starts the examples run in `.github/workflows/ci.yml` name it.

## Files
| Path | Create or change | Holds |
|---|---|---|
| `.github/workflows/ci.yml` | Change | The pattern that sets `examples=true` matches `scripts`, `src` and `examples` (SD-3) |
| `.changeset/ci-examples-src.md` | Create | A patch changeset: a change under `src` also starts the examples run |

## Reuses
- `test/affected.test.ts` `wf`: the helper that reads a workflow file; the new test goes in this file beside the tests of `ci.yml`.

## Tests first
SD-3: in `test/affected.test.ts`, written first and watched failing, tagged `covers: ops/REQ-64/SD-3`. The test reads `ci.yml` with `wf("ci.yml")` and expects the text `^(scripts|src|examples)/`. A mutant that takes `src` out of the pattern fails it.

## Build
In `.github/workflows/ci.yml` change `grep -qE '^(scripts|examples)/' changed.txt` to `grep -qE '^(scripts|src|examples)/' changed.txt`. Keep the file formatting as it is. The changeset names `@antonygiomarxdev/scriptorium` with `patch`.

## Done when
`bun test test/affected.test.ts`

## Out of scope
The typecheck and package lists (SPEC-01-18) and the mutation list (SPEC-01-19).

## Open questions
None.
