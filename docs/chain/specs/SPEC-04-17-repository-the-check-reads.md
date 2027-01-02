# SPEC-04-17: The repository that the shell check reads

Status: Approved (2027-01-02)
Approval: content panz-9NMkM1O; rests on ../tp/TP-04-gate-before-code.md nfjz9Pce0K5z
Rests on: ../tp/TP-04-gate-before-code.md
Blocked by: none

## Summary
`src/shell/look.ts` gets `sharesRepository`, which asks the repository of the project which folders are its own, so that the shell check runs git in no other. A recorded folder that was replaced is not one of them. Its `git status` also runs nothing inside a submodule of the index. Step B-9 of TP-04.

Last change: 2027-01-01, two paths are the same folder only when the disk says so: a look-alike name passed as the project's folder

## Rows
Quoted from: ../tp/TP-04-gate-before-code.md

| B-9 | `sharesRepository` works, and `git status` runs nothing in a submodule; no hook uses the first yet | `src/shell/look.ts`, `src/shell/index.ts`, `scripts/mutation.ts` | none | B-2 |

## Files
| Path | Create or change | Holds |
|---|---|---|
| `src/shell/look.ts` | Change | `sharesRepository`, and `--ignore-submodules=dirty` in the `status` call (B-9) |
| `src/shell/index.ts` | Change | It passes on `sharesRepository` too (B-9) |
| `scripts/mutation.ts` | Change | `"test/shell-repo.test.ts"` added to the list of `"src/shell/look.ts"` in the `MAP` |
| `test/shell-repo.test.ts` | Create | The cases under Test cases (B-9) |

## Reuses
- `scripts/paths.ts` `typed`: turns every backslash into a slash.
- Built by earlier specs: `changedSince` of src/shell/index.ts (SPEC-04-8), and in src/shell/look.ts the way it finds the worktree of a folder, also of one that does not exist (SPEC-04-7); `repo`, `put`, `git` and `folder` of test/gate-project.ts (SPEC-04-6).

## Tests first
B-9, as the cases below in `test/shell-repo.test.ts`, written before the code, each under the comment `// covers: chain/TP-04/B-9`. The file fails before the build because `src/shell/index.ts` does not export `sharesRepository`.

## Test cases
P is `repo({ "a.ts": "x" })`, Q another such repository. MARK is a file of a `folder()` that does not exist; PROG is a file of that folder with mode 0o755 that holds the two lines `#!/bin/sh` and `echo ran > "<MARK with forward slashes>"`. "Hostile in D" is: `git config` in D of `core.fsmonitor`, `filter.x.clean` and `filter.x.smudge`, each PROG with forward slashes inside double quotes in the value, and a file ".gitattributes" with `* filter=x`. "true" and "false" are what `sharesRepository(worktree, project)` gives.
1. True: (P, P); (P, P/src) where "src" is a folder of P; (P, P/gone) where there is no "gone"; a linked worktree W of P (`git worktree add -q`) as `worktree` with P as `project`, and P with W; the worktree of a submodule of P at "vendor/lib" (`git -c protocol.file.allow=always submodule add -q <Q> vendor/lib`, committed) with P; a submodule added the same way in W, with P; the submodule "vendor/lib" after `git sparse-checkout set docs` in it; and, with a linked worktree X of the repository of "vendor/lib" as `project`, the folder "vendor/lib" as `worktree`.
2. False: (Q, P); P/evil with its own `git init`; P/copy whose ".git" file says `gitdir: ../.git`; P/twin whose ".git" file holds the same text as that of W; P/nested added with `git clone` and then `git submodule add`, whose ".git" is a folder; P/fake whose ".git" folder holds a "HEAD" and a file "commondir" that names the ".git" of P.
3. False when the project is in no repository: (P, `folder()`). It throws when git fails in the project: (P, D) where the ".git" file of D says `gitdir: ` and a folder that does not exist, and (P, R) where R is a repository whose ".git/HEAD" holds `nonsense`.
4. A worktree replaced without telling git. W is a linked worktree of P; delete the folder W, make it again with `git init` and make it hostile. `git worktree list` in P still names it. (W, P) is false and there is no MARK. The same when the new W holds only a ".git" file that says `gitdir: ` and the ".git" of Q.
5. Nothing runs in another repository: after (P/evil, P) with P/evil hostile there is no MARK.
6. A submodule of the index: P has a folder "sub" that is a repository with one commit, added with `git add sub` and committed; "sub" hostile but for the ".gitattributes", a new text in its file, then `changedSince(P, Date.now() - 60000, Date.now(), [])`: it returns and there is no MARK.
7. A look-alike name. P is a repository in the folder "kit" of a `folder()`, W a linked worktree of P, and K a folder beside "kit" whose name is U+212A (the Kelvin sign) followed by "it", made with `git init` and hostile. (K, P) and (K, W) are false and there is no MARK. When the disk says that K is the same folder as "kit", as a standard macOS disk does, the case ends before them.

## Build
1. `sharesRepository(worktree: string, project: string): boolean`. The root of `project` is the worktree that holds it, found as `worktreesNamed` finds that of `cwd`; with none, `false`.
2. In the root, and nowhere else, run `git rev-parse --git-common-dir` (resolve it from the root, take the real path) and `git worktree list --porcelain -z`. When either fails, throw an `Error` with what git wrote.
3. Take the real path of `worktree`; with none, `false`. When its text is exactly (`===`) that of the real path of the root, or it is the same folder as the root, `true`. In steps 3 to 5, two paths are the same folder only when `statSync` with `{ bigint: true }` gives both the same `dev` and the same `ino`, and that `ino` is not 0; an error gives no. Except for that exact equality with the root, never decide it by comparing the two texts, with `samePath` or otherwise.
4. The recorded pairs of a folder and its folder of git: the first folder listed, with the common folder; the folder that `core.worktree` of the common folder names, resolved from it, when it has one, with the common folder; each folder F of `<common>/worktrees`, with the parent of the path that its file "gitdir" holds (resolved from F), when `git worktree list` names that parent; and each folder M of git under `<common>/modules` or `<F>/modules`, with its `core.worktree` resolved from M. Under "modules", a folder that holds a file "HEAD" is an M, and its own "modules" is read the same way; one without is read for the folders in it. Read `core.worktree` of the common folder or of an M with `git config --file <that folder>/config.worktree core.worktree`, run in the root, and when that gives no value, from `<that folder>/config`: git moves it there for a sparse checkout. No value, a config that git cannot read, or an F whose "gitdir" cannot be read gives no pair.
5. `true` only when a pair has the same folder as `worktree` and `<worktree>/.git`, seen with `lstat`, is the same folder as that folder of git, or is a file whose text without its line end is `gitdir: ` followed by exactly the folder of git, or its path from `worktree`, both as `typed` gives them. Never resolve what the file says. A link, another text or an error of the disk gives `false`.
6. Add `--ignore-submodules=dirty` to the `status --porcelain` call of `changedSince`, and nothing else to it.
7. No branch on the operating system. Add `.changeset/shell-repository.md`, an empty changeset, the two lines `---` and `---`. Leave `bun test test/shell-look.test.ts test/shell-changes.test.ts --timeout 180000`, `bun run typecheck` and `bun run format:check` passing.

## Done when
`bun test test/shell-repo.test.ts --timeout 120000 && bun test test/mutation.test.ts test/borders.test.ts test/no-system-branches.test.ts --timeout 120000`

## Out of scope
Who calls `sharesRepository` (SPEC-04-12, SPEC-04-14). The edit hook, which runs only `git rev-parse`.

## Open questions
None.
