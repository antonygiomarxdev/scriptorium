# SPEC-01-20: A test fails on a skipped door, a cycle, an upward import or a loose file

Status: Approved (2026-12-21)
Approval: content ALbX9_249Kub; rests on ../../requests/REQ-64-organise-the-code-by-domain.md ijmxt2BgRJpm
Rests on: ../../requests/REQ-64-organise-the-code-by-domain.md
Blocked by: SPEC-01-18, SPEC-01-19

## Summary

One run: a function `borderFails` that reads the imports under `scripts/` and `src/` and lists each border break, and a test that runs it on made-up trees and on this repository. It answers REQ-64 SD-5 and the border rules of TD-8 of the cross-cutting TP.

Last change: 2026-12-21, first draft

One spec is one agent run: at most 80 lines, 3 files and one done command. Too big: split it into another spec, never add context. A spec decides nothing new.

## Rows
- SD-5: a test fails on a skipped door (an import of `src/<domain>/` that is not its `index.ts`, from outside the domain), on a cycle between domains, and on an import from `src/` into `scripts/` other than the shared helpers `format.ts` and `paths.ts`, until a later move puts them in a domain.

## Files
| Path | Create or change | Holds |
|---|---|---|
| `scripts/borders.ts` | Create | `borderFails`: skipped door, cycle, upward import, shared helper importing `src`, loose or nested file (SD-5) |
| `test/borders.test.ts` | Create | The tests of the rules on made-up trees and on this repository (SD-5) |
| `scripts/mutation.ts` | Change | One `MAP` entry: `scripts/borders.ts` with `test/borders.test.ts` (SD-5) |
| `.changeset/borders-test.md` | Create | A patch changeset: a test checks the borders between the domains of `src` |

## Reuses
- `scripts/paths.ts` `toPosix`: turns the backslashes of a Windows path into `/` before any comparison.
- `scripts/mutation.ts` `MAP`: the entry that the test of unmapped scripts asks for.

## Tests first
SD-5, in `test/borders.test.ts`, written first and watched failing, each test tagged `covers: ops/REQ-64/SD-5`. Each test makes a folder with `mkdtempSync(join(tmpdir(), "b-"))` and writes small files; domains `a`, `b` and `c` each have a door `index.ts` and a part `part.ts`; `scripts` holds an entry file, `format.ts` and `paths.ts`. Good tree: the door of `a` imports the door of `b`, the entry file imports the door of `a`, the part of `a` imports `format.ts` and its own door: no failure. Skipped door, one failure naming the file and the door: the part of `a` imports the part of `b` written with the extension `.ts` or without it; the entry file imports the part of `a`. Passes: the import of the folder of `b` (with or without a trailing slash) and of its `index` file (the door). Cycle, one failure naming the domains: `a` and `b` import the doors of each other; a ring `a`, `b`, `c`. Upward: a file of `src` imports `scripts/check.ts`: one failure; `paths.ts` passes. Shared: `scripts/format.ts` imports a door of `src`: one failure. Layout: a `.ts` file directly in `src`, and a subfolder inside a domain, each one failure. Reading imports: a multi-line import, a side-effect import and a dynamic import are read; an import line inside a comment or a string, and a type-only import, are not. The last test runs `borderFails` on this repository and expects `[]`. Each rule switched off (five mutants) fails at least one test.

## Build
```ts
export function borderFails(root: string): string[] // one line per break: "<file>: <what>"; [] when the tree is clean
```
Read the `.ts` files directly in the `scripts` folder and in each domain folder of `src` (if it exists). Get the specifiers with `new Bun.Transpiler({ loader: "ts" }).scanImports(source)`, which reads static, side-effect, re-export and dynamic imports and skips comments, strings and type-only imports; keep the relative ones. Resolve a specifier from the folder of the file to the first that exists of `x`, `x.ts`, `x/index.ts`, and compare with `toPosix`. The door of domain `d` is `src/d/index.ts`. The rules are those of SD-5, plus: a file of `SHARED` (`scripts/format.ts`, `scripts/paths.ts`) imports nothing from `src`, a `.ts` file directly in `src` fails, and a folder inside a domain fails. Find cycles on the graph of domains with a depth-first walk.

## Done when
`bun test test/borders.test.ts test/mutation.test.ts`

## Out of scope
Running `borderFails` from `check.ts`, moving any file of `scripts`, reading the test folder (a test of one part may import that part), type-only imports (they leave no link when the program runs), and the rule that effects sit at the edge, which stays a point of review.

## Open questions
None.
