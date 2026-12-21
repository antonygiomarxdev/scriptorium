# SPEC-01-19: The mutation list reads src/

Status: Approved (2026-12-21)
Approval: content f3DUO6N6rK3y; rests on ../../requests/REQ-64-organise-the-code-by-domain.md ijmxt2BgRJpm
Rests on: ../../requests/REQ-64-organise-the-code-by-domain.md
Blocked by: none

## Summary

One run: the list of files the nightly mutation run covers reads `src/<domain>/*.ts` as well as `scripts/*.ts`, so a part with no map entry is reported as unmapped. It answers REQ-64 SD-4 and TD-8 of the cross-cutting TP.

Last change: 2026-12-21, first draft

One spec is one agent run: at most 80 lines, 3 files and one done command. Too big: split it into another spec, never add context. A spec decides nothing new.

## Rows
- SD-4: the nightly mutation list reads `src/<domain>/*.ts` as it reads `scripts/*.ts`, so a part with no map entry is reported as unmapped.

## Files
| Path | Create or change | Holds |
|---|---|---|
| `scripts/mutation.ts` | Change | `onDisk` returns the `scripts/*.ts` files and the `src/<domain>/*.ts` files, as paths with `/` (SD-4) |
| `test/mutation.test.ts` | Change | A test for `src/` beside the existing MUT-2 test, and the map-key test accepts `src/<domain>/<file>.ts` (SD-4) |
| `.changeset/mutation-reads-src.md` | Create | A patch changeset: the nightly mutation run lists the code under `src` |

## Reuses
- `scripts/mutation.ts` `unmapped`: it already compares the files on disk with the map; only the list of files on disk grows.
- Precedent: the MUT-2 test in `test/mutation.test.ts` that writes a probe file, expects it listed and removes it in `finally`; copy its pattern.

## Tests first
SD-4: in `test/mutation.test.ts`, written first and watched failing, tagged `covers: ops/REQ-64/SD-4`. The probe test creates a file `part.ts` in a new folder `zz-probe` of the `src` folder at the repository root (`mkdirSync`, removed in `finally`), and expects `unmapped()` to equal the one path `src`, a slash, `zz-probe`, a slash and `part.ts`; afterwards `unmapped()` is `[]` again. A second case: a file `index.ts` in the same folder is listed too. A mutant that reads only `scripts/` fails both. Remove only the `zz-probe` folder with `rmSync(path, { recursive: true, force: true })`, and the `src` folder itself only when the test made it (record that with `existsSync` before `mkdirSync`). A third case: the result is sorted, so the path of `index.ts` comes before the path of `part.ts`. The test that checks every `MAP` key starts with `scripts/` now accepts a key that matches `/^(scripts|src\/[^/]+)\/[^/]+\.ts$/`; a key directly under the `src` folder, or in any other folder, still fails it. The tests already there, which run with no `src` folder, stay green.

## Build
```ts
const onDisk = (): string[] // "scripts/<f>.ts" for each .ts in scripts/, then "src/<domain>/<f>.ts" for each .ts in each folder of src/; [] for src when the folder does not exist
```
Use `readdirSync` with `withFileTypes`; sort the result. `MAP` stays as it is: each part adds its own entry in its own spec.

## Done when
`bun test test/mutation.test.ts`

## Out of scope
The typecheck and package lists (SPEC-01-18), the border test (SPEC-01-20), and any entry in `MAP` for a file of `src/`.

## Open questions
None.
