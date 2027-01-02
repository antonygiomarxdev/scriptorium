# SPEC-04-8: What changed in a worktree between two moments

Status: Approved (2026-12-29)
Approval: content ederTnUQdb2a; rests on ../tp/TP-04-gate-before-code.md nfjz9Pce0K5z
Rests on: ../tp/TP-04-gate-before-code.md
Blocked by: SPEC-04-7

## Summary
`src/shell/look.ts` gets `changedSince`: it asks git which files of a worktree differ from the last commit or were committed by hand, and keeps those written or moved between two moments. Nothing calls it yet. Second of the two specs of step B-2 of TP-04.

Last change: 2026-12-24, first draft

## Rows

| B-2 | `worktreesNamed` and `changedSince` work, each tested alone, and no hook uses them yet | `src/shell/look.ts`, `src/shell/index.ts`, `scripts/mutation.ts` | none | none |
- B-2 tests, one by one: each way of writing of the Context, a file already changed, a file with an accent and a space, a nested worktree, a merge in progress, each kind of reflog entry of TD-1, a repository with no commit, and a git folder that is broken.

## Files
| Path | Create or change | Holds |
|---|---|---|
| `src/shell/look.ts` | Create or change | SPEC-04-7 creates it; this run adds `Changes` and `changedSince` (B-2) |
| `src/shell/index.ts` | Create or change | The door also passes on `changedSince` and the type `Changes` (B-2) |
| `scripts/mutation.ts` | Change | `"test/shell-changes.test.ts"` added to the list of `"src/shell/look.ts"` in the `MAP` |
| `test/shell-changes.test.ts` | Create | The cases under Test cases (B-2) |

## Reuses
Nothing to reuse: `scripts/history.ts` reads the committed text of one document, and `changedDocs` of `scripts/hook-doc-check.ts` gives only the names of the changed documents, with no time and no letter. `src/` may import only `paths.ts` and `format.ts` from `scripts/`.
- Precedent: SPEC-04-7-worktrees-a-command-names.md, the first half of the same file.

## Tests first
B-2, as the cases below in `test/shell-changes.test.ts`, written before the code, each under the comment `// covers: chain/TP-04/B-2`. The file fails before the build because `changedSince` does not exist.

## Test cases
R is a new repository on the branch `main` with "a.ts" and "b.ts" in one commit; run git with `-c user.name=t -c user.email=t@example.com -c commit.gpgsign=false -c core.autocrlf=false`. `look(R, f)` waits 1,700 ms, takes `since = Date.now() - 100`, runs `f`, and returns `changedSince(R, since, Date.now() + 100, ["package.json", "CHANGELOG.md"])`: the wait is longer than the second that git rounds to. `paths` is every `path` of every `files`, sorted; `lines` is every `line` of the `rows` of one item, sorted, written here with a space for the tab. An `afterAll` deletes every folder.
1. Ways of writing. "far.ts" lies outside R with both times set to 1970 (`utimesSync`), and "drafts/d.ts" outside R was written before the wait. `f` writes "src/né w.ts", adds a line to "a.ts", writes "touched.ts" and sets both its times to 1970, writes "tmp.x" and renames it over "b.ts", moves "far.ts" to "moved.ts" and the folder "drafts" to "src/drafts". One item; `paths` are a.ts, b.ts, moved.ts, src/drafts/d.ts, src/né w.ts, touched.ts; its `lines` are `A moved.ts`, `A src/drafts/d.ts`, `A src/né w.ts`, `A touched.ts`, `M a.ts`, `M b.ts`. Then `f` runs `git rm -q --cached a.ts` and writes "a.ts", so that git gives it twice: it stands once in `paths`.
2. What was there before. "package.json", "app/CHANGELOG.md", ".changeset/x.md" and ".gitignore" with `dist/` are committed; then the first two are changed and ".changeset/x.md", "app/.changeset/y.md" (committed too) and "b.ts" deleted, all before the wait, when ".changeset/z.md" is also written, added and deleted. `f` writes "dist/x.js" and runs `git worktree add -q w -b w`. `paths` is empty; `lines` are `D .changeset/x.md`, `D app/.changeset/y.md`, `M app/CHANGELOG.md`, `M package.json`; only the two `M` have an `at`.
3. The end. The test takes `since` and `until` itself, waits 700 ms, writes a file and then calls `changedSince`: it is in no `files`.
4. A commit by hand. "c.ts" is written before the wait; `f` changes "a.ts", deletes "b.ts", and runs `git add .` and `git commit`. Two items: the first empty, the second with `lines` `A c.ts`, `D b.ts`, `M a.ts` and `files` only a.ts. Then `git commit --amend -m n` alone: `paths` is empty. HEAD is a merge of two branches that changed different files, and `f` writes "a.ts" and runs `git commit -q -a --amend --no-edit`: the second item has the one line `M a.ts` and `files` a.ts; with `f` deleting "a.ts" and the same amend, the one line `D a.ts` and no `files`. What an amend only carries: both branches changed other lines of "a.ts", and `f` is `git merge -q --no-edit side` and then `git commit -q --amend -m n`: `paths` is empty; the same with `git cherry-pick <a commit that changes a.ts>` in place of the merge. `f` gives "a.ts" back the text it had in the first parent of a merge and amends: `paths` is a.ts.
5. No longer what the commit gave. The branch `other` is at the first commit; `f` changes "a.ts", commits it and runs `git checkout -q other`: `paths` is empty.
6. From another place. The branch `side` has a commit that changes "a.ts", and `main` a later one that changes "b.ts". On a new branch from `main` each time, `f` is one of `checkout -q side`, `merge -q --no-edit side`, `rebase -q side`, `cherry-pick <the commit>`, `reset -q --hard side`, `pull -q --no-rebase --no-edit . side`, `am -q <the patch of that commit>` (`git format-patch -1 --stdout side`), and `revert --no-edit` of the commit of "b.ts": `paths` is empty for each. `merge -q --squash side` gives a.ts; and so does `stash pop -q` of a change of "a.ts" stashed before the wait.
7. Not finished. A merge of two versions of "a.ts" that stopped at a conflict: with `f` writing "n.ts" the answer is `[]`; with `f` writing "a.ts" and running `git commit -q -a --no-edit`, which ends the merge, `paths` is empty. The same two answers for a `cherry-pick` that stopped at a conflict; for a `revert` that did, whose commit has the title `Revert "..."`; and for the `revert` of that commit after one more change of "a.ts", whose title is `Reapply "..."` or, in an older git, `Revert "Revert ...`. While a `rebase` and an `am` are stopped at a conflict, with `f` writing "n.ts", the answer is `[]`.
8. No commit yet, only `git init`: `f` writes "a.ts" and there is one item with it. In another one `f` writes "a.ts", adds it and makes the first commit: `paths` is a.ts. An R whose ".git/HEAD" holds `nonsense`: it throws an `Error` whose message contains `not a git repository`.
9. Line ends. "w.ts" is committed with CRLF and then `git config core.autocrlf true` is set in R; `f` changes a line of it, still with CRLF, and commits with no `-c core.autocrlf`: `paths` is w.ts.
10. A submodule: R gets one with `git -c protocol.file.allow=always submodule add -q <another repository> lib` before the wait and `f` writes "lib/x.ts": `paths` is empty.

## Build
```ts
export type Changes = { rows: { line: string; at?: number }[]; files: { path: string; at: number }[] };
export function changedSince(worktree: string, since: number, until: number, bumpFiles: string[]): Changes[]; // times in ms; line is "<letter>\t<path>"; paths relative to the worktree with forward slashes
```
Run each git call in `worktree` as `git --no-optional-locks -c core.quotepath=off ...` with `Bun.spawnSync` and `maxBuffer: 2 ** 30`. One that does not exit 0 throws an `Error` with what it printed on stderr. In this order:
1. `rev-parse --git-dir`, resolved from `worktree`. When that folder holds `MERGE_HEAD`, `CHERRY_PICK_HEAD`, `REVERT_HEAD`, `rebase-merge`, `rebase-apply` or `sequencer`, return `[]`.
2. `status --porcelain -z -uall --no-renames`, ended before the call of step 4 starts. Each entry is two letters, a space and a path. Pass over an `AD`: a file that was added, never committed, and is gone. The letter of any other is `D` when either is `D`, `A` when either is `A` or for `??`, and else `M`. A path that two entries give is taken once, from the first. This gives the first item. Its `files`: the ones whose time (step 3) is from `since` to `until`, both included. Its `rows`: those, each with its time in `at`; every `D` whose path is `.changeset/<name>.md`, at the root or in any folder, with no `at` unless it is one of those; no other `D` with nothing at its path; and one written outside the two moments, with its `at`, only when its path is one of `bumpFiles` or ends with `/` and one of them.
3. The time of a file is the later of its own `ctimeMs` by `lstat`, never `mtimeMs`, and that of a moved folder: a folder above it, below the worktree, whose `ctimeMs` is from `since` to `until` and whose `mtimeMs` is before `since`. Ask each folder once. A path that is not there or that `lstat` calls a folder is never in `files`, and in the first item it is in `rows` only as a deleted changeset: git lists a nested worktree and a changed submodule as folders.
4. `rev-parse --verify --quiet HEAD`: exit code 1 means no commit yet, and the first item is all; any other code but 0 throws. Else `log -g --no-show-signature --date=unix --format=%H%x09%gd%x09%gs`: the reflog of this worktree, the newest first, each line with a hash, `HEAD@{<second>}` and a text. Take the lines whose second is `Math.floor(since / 1000)` or later. Of these keep an entry whose text starts with `commit`, but not `commit (merge)`, `commit (cherry-pick)`, `commit: Revert "` or `commit: Reapply "`. Each one kept is one more item, in that order.
5. The item of a commit: `diff-tree --no-commit-id --raw --no-renames --abbrev=40 -r --root -z <commit>` prints pairs, `:<mode> <mode> <old id> <new id> <letter>` and `<path>`. An entry that starts with `commit (amend)` is read as what the amend changed: the same call with `<replaced> <commit>` in place of `<commit>`, where the replaced commit is the hash of the next line of the reflog; with no next line it is read as any other. Every pair is a row, with no `at`. In `files` go those that are not `D`, whose time (step 3) is from `since` to `until`, and that still hold what the commit gave them: `status` did not list the path, and its id in `ls-tree -r -z HEAD` (entries `<mode> <type> <id><tab><path>`) has the same first 40 characters as the new id. Ask for that list once, and only when a file needs it. Do not hash the file on disk: with `core.autocrlf` the hash differs from the committed one for a file stored with CRLF.

Never use `git diff`, which takes the index lock. No branch on the operating system. Add `.changeset/shell-changes.md`, an empty changeset, the two lines `---` and `---`. Leave `bun test test/shell-look.test.ts`, `bun run typecheck` and `bun run format:check` passing.

## Done when
`bun test test/shell-changes.test.ts --timeout 120000 && bun test test/mutation.test.ts test/borders.test.ts test/no-system-branches.test.ts --timeout 120000`

## Out of scope
Which project a file belongs to and whether it is refused (SPEC-04-10). A commit whose date is set by hand: git dates its reflog entry with that date and it is not seen, as FR-CHAIN-04-11 says.

## Open questions
None.
