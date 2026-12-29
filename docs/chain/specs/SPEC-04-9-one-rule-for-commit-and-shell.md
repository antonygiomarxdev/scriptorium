# SPEC-04-9: One rule for the commit and the shell

Status: Approved (2026-12-29)
Approval: content 6DFNIWyabnEp; rests on ../tp/TP-04-gate-before-code.md IDammMUf_UGC
Rests on: ../tp/TP-04-gate-before-code.md
Blocked by: none

## Summary
The part of the commit check that says which changed files the gate refuses becomes one function, `commitRefusals`, that the shell check will call too. What the commit check prints does not change. Step B-3 of TP-04.

Last change: 2026-12-24, first draft

## Rows

| B-3 | `commitRefusals` exists, `RELEASE_BUMP_FILES` is exported, and the check at commit time uses the first and prints what it did before | `scripts/pre-commit.ts` | none | none |

## Files
| Path | Create or change | Holds |
|---|---|---|
| `scripts/pre-commit.ts` | Change | `commitRefusals`, `gated` and the exported `RELEASE_BUMP_FILES` (B-3) |
| `scripts/mutation.ts` | Change | `"test/commit-refusals.test.ts"` added to the list of `"scripts/pre-commit.ts"` in the `MAP` |
| `.changeset/commit-refusals.md` | Create | An empty changeset, the two lines `---` and `---`: nobody notices this step |
| `test/commit-refusals.test.ts` | Create | The cases under Test cases (B-3) |

## Reuses
- `scripts/pre-commit.ts` `releaseBump`: whether a set of name and status rows is a version bump.
- `scripts/gate.ts` `gateFile`: the refusal of one file, or nothing; `chainState`: the documents of a project, read once.
- `scripts/paths.ts` `isTest`, `toPosix`.

## Tests first
B-3, as the cases below in `test/commit-refusals.test.ts`, written before the code, each under the comment `// covers: chain/TP-04/B-3`. The file fails before the build because `scripts/pre-commit.ts` does not export `commitRefusals`.

## Test cases
P is a temporary folder, deleted by an `afterAll`, with "docs/PRODUCT.md", "docs/a/PRD.md" and "docs/a/frd/FRD-01-x.md", each `# X` and `Status: Approved (2026-12-20)`, ".scriptorium/config.json" `{"format":5}`, and "docs/a/specs/SPEC-01-1-x.md", approved the same way, with `Rests on: ../frd/FRD-01-x.md` and a `## Files` table with a row for `src/ok.ts`. NO(f) is a text that starts with `[format 2] <f>: no approved spec names it in its Files table`.
1. The files "src/b.ts", "src/ok.ts", "docs/x.md", ".changeset/x.md", "test/a.test.ts", ".scriptorium/config.json" and "src/a.ts", with a row `A\t<file>` for each: two texts, NO(src/b.ts) and NO(src/a.ts), in the order of the files.
2. A version bump, with the rows `M\tpackage.json`, `M\tCHANGELOG.md`, `M\t.claude-plugin/plugin.json`, `D\t.changeset/x.md` and the first three as files: none. The same rows with "package.json" as the only file: none. The same rows and one more, `M\tsrc/b.ts`, with the four files: NO for each of the four.
3. No row for the changeset, `M\tpackage.json` alone, and that file: NO(package.json).
4. With a state: `commitRefusals(P, rows, ["src/b.ts"], chainState(P))` gives what it gives without one. Then "docs/a/specs/SPEC-01-2-x.md", approved, is added with a row for `src/b.ts`: with the state taken before, the call still gives NO(src/b.ts), so it does not read the chain again; with no state it gives none.
5. The chain is read only when a file needs it: with "docs/a/PRD.md" of P replaced by a folder of that name, `chainState(P)` throws, and `commitRefusals(P, [], ["docs/x.md", ".scriptorium/config.json"])` gives `[]`.
6. `gated`: true for "src/a.ts", "package.json" and "app/docs/x.md"; false for "docs/x.md", ".changeset/x.md", ".scriptorium/config.json", "test/a.ts" and "src/a.test.ts".
7. `[...RELEASE_BUMP_FILES].sort()` is `.claude-plugin/plugin.json`, `CHANGELOG.md`, `package.json`.

## Build
```ts
export const RELEASE_BUMP_FILES: Set<string>; // as today, now exported
export const gated: (p: string) => boolean; // a path that a commit is judged by
export function commitRefusals(root: string, rows: string[], files: string[], state?: ReturnType<typeof chainState>): string[]; // the texts of gateFile, with their [format N] tag
```
1. The test that `changesetRule` holds inside its `find` is turned into one function, `exempt(p)`: true for a path under `docs/` or `.changeset/` and for a test. `changesetRule` looks for a path that is not exempt, as today. `gated(p)` is true for a path that is not exempt and not under `.scriptorium/`.
2. `commitRefusals`: `rows` are lines `<letter>\t<path>`, only to ask `releaseBump`; `files` are the paths to judge, relative to `root`, each through `toPosix`. Leave out a file that is not `gated`, and one of `RELEASE_BUMP_FILES` when the rows are a bump. When none is left, return `[]` before the chain is read. Else ask `gateFile` for each, in order, with one state: the one given, or one `chainState(root)`.
3. The main part of the script calls `commitRefusals(top, stagedRows, staged)` in place of its own two exceptions, and its variables `bump` and `state` go away. The order of the messages stays.
4. Every test of `test/hooks.test.ts` and `test/install.test.ts` passes unchanged. Leave `bun run typecheck` and `bun run format:check` passing.

## Done when
`bun test test/commit-refusals.test.ts --timeout 120000 && bun test test/hooks.test.ts test/install.test.ts test/review-record.test.ts test/mutation.test.ts test/borders.test.ts --timeout 120000`

## Out of scope
The hook that calls it after a shell command (SPEC-04-10). The refusal of a built spec, which no spec has built yet.

## Open questions
None.
