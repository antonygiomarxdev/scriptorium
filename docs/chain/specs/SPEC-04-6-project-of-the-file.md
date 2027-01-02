# SPEC-04-6: The project of a file is found from the file

Status: Approved (2026-12-29)
Approval: content WmdH8nQRszpz; rests on ../tp/TP-04-gate-before-code.md nfjz9Pce0K5z
Rests on: ../tp/TP-04-gate-before-code.md
Blocked by: none

## Summary
`projectOf` walks up from the file and no longer asks which folder the session is in, so the edit hook judges a file by its own project from any folder. Step B-1 of TP-04.

Last change: 2026-12-24, first draft

## Rows
Quoted from: ../frd/FRD-04-gate-before-code.md

| EX-46 | RULE-8 | negative | No spec lists src/b.ts and the session is in the folder src/ | the agent edits src/b.ts with an edit tool | it is refused as from the root of the project |
| EX-47 | RULE-8 | negative | The session is in another project, and no spec of this one lists src/b.ts | the agent edits src/b.ts of this project with an edit tool | it is refused with the documents of this project |
| EX-48 | RULE-8 | boundary | The folder examples/larder of a project holds a docs/PRODUCT.md of its own and is not a repository of its own | the agent edits examples/larder/src/x.ts or examples/larder/docs/PRD.md, from the root or from examples/larder | it is judged by the documents of the outer project, under that path, and refused when no spec of the outer project names it |
| EX-59 | RULE-8 | boundary | A format 2 project in no git repository, and no spec lists src/b.ts | the agent edits src/b.ts with an edit tool | it is refused as in a repository |
| EX-61 | RULE-8 | boundary | A project has the submodule vendor/lib, which holds no docs/PRODUCT.md, and no spec lists vendor/lib/a.ts | the agent edits vendor/lib/a.ts with an edit tool | it is refused by the documents of the project, as vendor/lib/a.ts |
| EX-62 | RULE-8 | boundary | The worktree .claude/worktrees/old, inside a project, is on a branch with no docs/PRODUCT.md | the agent edits src/a.ts of that worktree with an edit tool | the hook does nothing: the file belongs to no project |
| EX-65 | RULE-8 | positive | An approved spec lists src/a.ts in Files, every row it quotes has a test, and the session is in the folder src/ | the agent edits src/a.ts with an edit tool | the edit goes ahead |

## Files
| Path | Create or change | Holds |
|---|---|---|
| `scripts/hook-doc-check.ts` | Change | `projectOf(abs)` as under Build; `worktreesOf`, `canon` and the imports that only they used go away (every row) |
| `scripts/hook-gate.ts` | Change | It calls `projectOf(abs)` and exits 0 when there is no project (every row) |
| `scripts/mutation.ts` | Change | `"test/hook-gate-project.test.ts"` added to the lists of `"scripts/hook-doc-check.ts"` and `"scripts/hook-gate.ts"` in the `MAP` |
| `test/gate-project.ts` | Create | The helpers under Build, which the later specs of TP-04 use too |
| `test/hook-gate-project.test.ts` | Create | The cases under Test cases (every row) |

## Reuses
- `scripts/hook-doc-check.ts` `isChainProject`: whether a folder holds `docs/PRODUCT.md`.
- `scripts/hook-gate.ts`: its `try` already turns an error into a refusal, "Scriptorium gate hook failed: <message>" with exit code 2.

## Tests first
EX-46, EX-47, EX-48, EX-59, EX-61, EX-62, EX-65, as the cases below in `test/hook-gate-project.test.ts`, written before the code, each under a comment `// covers: chain/FRD-04/EX-n` with the id it names. On the code of today every case but 2 fails.

## Test cases
Each case calls `hook("hook-gate.ts", { cwd, tool_input: { file_path } })` of `test/gate-project.ts`. "Refused as X" means exit code 2 and `X: no approved spec names it in its Files table` on stderr; "allowed" means exit code 0 and nothing printed. `file_path` is absolute unless the case says otherwise. P is `repo(chain(5))`.
1. EX-46. P, file "src/b.ts", from "src", from "docs" and from the root: refused as `src/b.ts`. The same with `file_path` `b.ts` from "src".
2. EX-65. P with "test/a.test.ts", which holds `// covers: a/FRD-01/EX-4` (written in the test as two joined texts, so that the trace of this repository does not count it), and `specFor("src/a.ts", "| EX-4 | RULE-1 | positive | a | b | c |")` at "docs/a/specs/SPEC-01-1-x.md", file "src/a.ts" from "src": allowed.
3. EX-47. Two projects, P and Q; Q has a spec for "src/b.ts" and P one for "src/ok.ts". From Q, "src/b.ts" of P: refused as `src/b.ts`. From Q, "src/ok.ts" of P: allowed. From a folder that is in no project, "src/b.ts" of P: refused.
4. EX-48. P that also holds "examples/larder/docs/PRODUCT.md" and a spec for "examples/larder/src/ok.ts". From the root and from "examples/larder": "examples/larder/src/x.ts" and "examples/larder/docs/PRD.md" are refused under those whole paths, and "examples/larder/src/ok.ts" is allowed.
5. EX-59. The files of `chain(5)` in a folder with no repository, "src/b.ts" from "src": refused as `src/b.ts`.
6. EX-61. LIB is a repository with one file, "a.ts". P gets it with `git -c protocol.file.allow=always submodule add -q <LIB> vendor/lib`, and a second time from a clone that is already there: `git clone -q <LIB> vendor/two` and then the same `submodule add` for "vendor/two", whose `.git` is a folder. From the root and from "vendor/lib", "vendor/lib/a.ts": refused as `vendor/lib/a.ts`; "vendor/two/a.ts": refused as `vendor/two/a.ts`. Put "docs/PRODUCT.md" in "vendor/lib": "vendor/lib/docs/x.md" is allowed, since the submodule is now a project of its own.
7. EX-62. A repository whose first commit holds only "r.txt", with the branch `old` there, and whose second commit holds the files of `chain(5)`; then `git worktree add -q .claude/worktrees/old old`. From the root, "src/a.ts" of that worktree: allowed. A clone of LIB at "tools/lib", not a submodule, "a.ts" in it: allowed.
8. EX-46, when git cannot say it. P with a folder "bad" whose `.git` is a file that holds `nonsense`, file "bad/a.ts": exit code 2 and `Scriptorium gate hook failed: ` on stderr. An empty folder "none/.git", file "none/a.ts": refused as `none/a.ts`.

## Build
```ts
// scripts/hook-doc-check.ts
export function projectOf(abs: string): string | undefined; // of a file; for a folder, pass a name inside it
// test/gate-project.ts
export function folder(): string; // a new empty folder in the real temporary folder, in no repository
export function put(root: string, files: Record<string, string>): void; // writes each file, with its folders
export function chain(format: number, extra?: Record<string, string>): Record<string, string>; // the files of a project
export function specFor(file: string, rows?: string): string; // an approved spec whose Files table names file and whose Rows section holds rows
export function git(cwd: string, ...args: string[]): string; // its stdout; throws with its stderr when it fails
export function repo(files: Record<string, string>): string; // a new repository on the branch main with these files in one commit
export function hook(script: string, input: unknown, o?: { cwd?: string; args?: string[]; tmp?: string }): { code: number; out: string; err: string };
```
1. `projectOf` starts at `dirname(abs)` and goes up. A folder that holds `docs/PRODUCT.md` is remembered, and a later one replaces it. At a folder that holds `.git` (a file, or a folder that holds `HEAD`, since git passes over any other) it returns what it remembers; when that is nothing, it goes on only if the folder is a submodule, and else returns `undefined`. At the top of the disk it returns what it remembers.
2. Whether it is a submodule is asked only when some folder further up holds `docs/PRODUCT.md`: `git -C <folder> rev-parse --show-superproject-working-tree` prints a path for a submodule and nothing for any other. When the call does not exit 0, throw an `Error` with what git printed on stderr.
3. In `hook-gate.ts`, `cwd` serves only to resolve a relative `file_path`. The check for a path outside the project goes away, since the project is always above the file.
4. `chain` gives "docs/PRODUCT.md", "docs/a/PRD.md" and "docs/a/frd/FRD-01-x.md", each `# X`, `Status: Approved (2026-12-20)`, and in the FRD the row `| EX-4 | RULE-1 | positive | a | b | c |`; and ".scriptorium/config.json" `{"format":<format>}`; then `extra`. `specFor` gives `# SPEC-01-1: X`, that status, `Rests on: ../frd/FRD-01-x.md`, `## Rows` with `rows`, and a `## Files` table with one row for the file. `git` adds `-c user.name=t -c user.email=t@example.com -c commit.gpgsign=false -c core.autocrlf=false`. `hook` runs `process.execPath` on the script of this repository; a string goes to stdin as it is and anything else as JSON; `cwd` is by default the real temporary folder, and `tmp` sets TEMP, TMP and TMPDIR. It deletes nothing: the whole run of the tests has its own temporary folder, which `test/tmp.ts` deletes at the end.
5. `bun test test/hooks.test.ts test/check.test.ts --timeout 120000` passes with no test changed, also those of a nested worktree. Add `.changeset/gate-by-the-file.md`, a patch: the edit hook now judges a file by its own project from any folder. No branch on the operating system. Leave `bun run typecheck` and `bun run format:check` passing.

## Done when
`bun test test/hook-gate-project.test.ts --timeout 120000 && bun test test/hooks.test.ts test/check.test.ts test/mutation.test.ts test/borders.test.ts --timeout 120000`

## Out of scope
Code written from the shell (SPEC-04-10). A commit of a project that is in a folder of its repository, which the commit check does not look at today.

## Open questions
None.
