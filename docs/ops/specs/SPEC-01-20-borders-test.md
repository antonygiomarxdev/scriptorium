# SPEC-01-20: A test fails on a skipped door, a cycle or an upward import

Status: Draft
Rests on: ../../requests/REQ-64-organise-the-code-by-domain.md
Blocked by: SPEC-01-18, SPEC-01-19

## Summary

One run: a function `borderFails` that reads the imports under `scripts/` and `src/` and lists each border break, and a test that runs it on made-up trees and on this repository. It answers REQ-64 SD-5 and the three border rules of TD-8 of the cross-cutting TP.

Last change: 2026-12-21, first draft

One spec is one agent run: at most 80 lines, 3 files and one done command. Too big: split it into another spec, never add context. A spec decides nothing new.

## Rows
- SD-5: a test fails on a skipped door (an import of `src/<domain>/` that is not its `index.ts`, from outside the domain), on a cycle between domains, and on an import from `src/` into `scripts/` other than the shared helpers `format.ts` and `paths.ts`, until a later move puts them in a domain.

## Files
| Path | Create or change | Holds |
|---|---|---|
| `scripts/borders.ts` | Create | `borderFails`: the skipped door, the cycle between domains and the upward import (SD-5) |
| `test/borders.test.ts` | Create | The tests of the three rules on made-up trees, and one on this repository (SD-5) |
| `scripts/mutation.ts` | Change | One `MAP` entry: `scripts/borders.ts` with `test/borders.test.ts` (SD-5) |
| `.changeset/borders-test.md` | Create | A patch changeset: a test checks the borders between the domains of `src` |

## Reuses
- `scripts/mutation.ts` `MAP`: the entry that the test of unmapped scripts asks for.
- Precedent: SPEC-01-19-mutation-reads-src.md, which made `src` part of that list.

## Tests first
SD-5, in `test/borders.test.ts`, written first and watched failing, each test tagged `covers: ops/REQ-64/SD-5`. Each test makes a folder with `mkdtempSync(join(tmpdir(), "b-"))` and writes small files with `writeFileSync`; the domains are `a` and `b`, each with a door file `index.ts` and a part file `part.ts`, and `scripts` holds one entry file. Good tree: the door of `a` imports the door of `b`, the entry file imports the door of `a`, and the part of `a` imports the shared helper `format.ts` of `scripts`: no failure. Skipped door: the part of `a` imports the part of `b`: one failure that names the file and the door of `b`; the entry file importing the part of `a` fails the same way; an import written as the folder of `b` with no file name resolves to the door and passes. A type-only import and an `export * from` count like any import. Cycle: the door of `a` imports the door of `b` and the door of `b` imports the door of `a`: one failure that names `a` and `b`; a ring of three domains `a`, `b`, `c` fails too. Upward: a file of `src` imports the `scripts` file `check.ts`: one failure; the same import of `paths.ts` passes. A part that imports a part of its own domain passes. The last test runs `borderFails` on this repository and expects `[]`. Each of three mutants (door rule off, cycle rule off, upward rule off) fails at least one test.

## Build
```ts
export function borderFails(root: string): string[] // one line per break: "<file>: <what>"; [] when the tree is clean
```
Read the `.ts` files directly in the `scripts` folder and in each folder of the `src` folder (if it exists). Take the relative specifiers of `import ... from "x"`, `import type ... from "x"` and `export ... from "x"`; resolve each with `path.resolve` from the file's folder, read a folder with no file name as its `index.ts`, and compare with `/` separators. Find cycles on the graph of domains with a depth-first walk. The three rules are the ones of SD-5; a file is in domain `d` when it is under `src/d`. `scripts/format.ts` and `scripts/paths.ts` are the shared helpers that `src` may import. Keep the list as a constant named `SHARED`.

## Done when
`bun test test/borders.test.ts test/mutation.test.ts`

## Out of scope
Running `borderFails` from `check.ts` or from CI beyond the normal test run, moving any file of `scripts`, reading dynamic imports, and reading the test folder (a test of one part may import that part directly).

## Open questions
None.
