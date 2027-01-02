# SPEC-04-11: The shell check says when it could not look, and leaves out what git brings

Status: Approved (2026-12-29)
Approval: content GMKD3xjpPoAP; rests on ../tp/TP-04-gate-before-code.md nfjz9Pce0K5z
Rests on: ../tp/TP-04-gate-before-code.md
Blocked by: SPEC-04-10

## Summary
`scripts/hook-shell.ts` tells the agent that the files of a command were not checked, and why, when git, the pin or the input fails, and says nothing of it where there is no project to protect. The cases of commits, merges, moves and stashes are proved through the hook. Second of the three specs of step B-4 of TP-04.

Last change: 2026-12-24, first draft

## Rows
Quoted from: ../frd/FRD-04-gate-before-code.md

| EX-30 | RULE-6 | negative | No spec lists src/a.ts and the project has no check at commit time | one shell command writes src/a.ts and commits it | the agent is told "src/a.ts: no approved spec names it in its Files table" |
| EX-38 | RULE-6 | negative | No spec lists src/a.ts, and git fails in the worktree | a shell command writes src/a.ts and ends | the agent is told that the files of that command were not checked, with the message of git |
| EX-40 | RULE-7 | negative | No spec lists src/a.ts, and a file outside the project was last written a month ago | a shell command moves that file to src/a.ts and ends | the agent is told "src/a.ts: no approved spec names it in its Files table": when it was moved counts, not when it was written |
| EX-41 | RULE-7 | positive | Another branch has a commit that changes src/a.ts, which no spec lists | a shell command switches to that branch, merges it, rebases on it, pulls it, resets to it, or brings the commit with a cherry-pick, and ends | nothing is told |
| EX-42 | RULE-7 | boundary | A merge stopped at a conflict and left src/a.ts, which no spec lists, changed | a shell command writes src/a.ts and ends | nothing is told while the merge is not finished |
| EX-54 | RULE-7 | negative | No spec lists src/drafts/a.ts, and the folder drafts/ holds a.ts, last written a month ago | a shell command moves the folder drafts/ to src/drafts/ and ends | the agent is told "src/drafts/a.ts: no approved spec names it in its Files table" |
| EX-55 | RULE-7 | negative | No spec lists src/a.ts, and a stash holds a change of it | a shell command brings back the stash and ends | the agent is told "src/a.ts: no approved spec names it in its Files table" |
| EX-60 | RULE-6 | boundary | A format 2 project in no git repository, and no spec lists src/b.ts | a shell command writes src/b.ts and ends | nothing is told |
| EX-63 | RULE-6 | boundary | The session is in a repository with no docs/PRODUCT.md, and git fails in it | a shell command ends | nothing is told |
| EX-64 | RULE-6 | negative | The session is in a format 2 project | the host sends the shell check input that it cannot parse | the agent is told that the files of that command were not checked, and why |
| EX-67 | RULE-7 | negative | Another branch has a commit that changes src/a.ts, which no spec lists | a shell command merges that branch squashed, which leaves the change uncommitted, and ends | the agent is told "src/a.ts: no approved spec names it in its Files table" |
| EX-68 | RULE-6 | negative | The .scriptorium/config.json of the project holds a text that cannot be read | a shell command that writes only docs/x.md ends, and then another that writes src/a.ts | nothing is told after the first; after the second the agent is told that its files were not checked, and that the configuration cannot be read |
| EX-77 | RULE-6 | negative | No spec lists src/a.ts | a shell command writes src/a.ts and ends, and the next command commits it before the check of the first one has looked | the check of the first command tells the agent "src/a.ts: no approved spec names it in its Files table" |
| EX-78 | RULE-7 | boundary | src/a.ts, which no spec lists, was already changed, and the default branch holds another version of it | one shell command commits it on its branch and switches to the default branch | nothing is told |

## Files
| Path | Create or change | Holds |
|---|---|---|
| `scripts/hook-shell.ts` | Create or change | SPEC-04-10 creates it; this run adds the line of a failure (EX-38, EX-60, EX-63, EX-64, EX-68); the other rows hold through `changedSince` |
| `scripts/mutation.ts` | Change | `"test/hook-shell-git.test.ts"` added to the list of `"scripts/hook-shell.ts"` in the `MAP` |
| `.changeset/shell-check-failures.md` | Create | An empty changeset, the two lines `---` and `---`: nobody notices this step |
| `test/hook-shell-git.test.ts` | Create | The cases under Test cases (every row) |

## Reuses
- `scripts/format.ts` `readFormat`: throws ".scriptorium/config.json: not valid JSON (...)" for a pin it cannot read.
- Built by earlier specs: `projectOf(abs)` of scripts/hook-doc-check.ts, which throws when git cannot say what a folder is, and the helpers of test/gate-project.ts, with `shell` and `tells` (SPEC-04-6, SPEC-04-10); `worktreesNamed` and `changedSince` of src/shell/index.ts (SPEC-04-7, SPEC-04-8).

## Tests first
EX-30, EX-38, EX-40, EX-41, EX-42, EX-54, EX-55, EX-60, EX-63, EX-64, EX-67, EX-68, EX-77, EX-78, as the cases below in `test/hook-shell-git.test.ts`, written before the code, each under a comment `// covers: chain/FRD-04/EX-n` with the id it names. Before the build cases 5, 6 and 7 fail; the others may pass, since SPEC-04-8 did their part.

## Test cases
P, `shell`, "tells X" and "nothing" are those of SPEC-04-10: P is `repo(chain(5))`; `shell(cwd, f, more)` waits 1,700 ms, runs `f` and then the hook; "tells X" is exit code 2 with `X: no approved spec names it in its Files table` on stderr; "nothing" is exit code 0 and nothing printed. UNCHECKED(folder) is the text `Scriptorium: the files that command changed in <folder with forward slashes> were not checked: `.
1. EX-30: `f` writes "src/a.ts" and commits it: tells it, and its line stands once. EX-77: the test does the steps of `shell` itself, with a commit of "src/a.ts" between the end of `f` and the hook, whose GIT_COMMITTER_DATE is a minute ahead, as one made while the hook looks, and `duration_ms` the time of both: tells it. EX-78: "src/a.ts" was changed before the wait; `f` commits it on the branch `mine` and goes back to `main`, which holds another version: nothing.
2. Both are made outside P before the wait. EX-40: `f` moves a file, with both times in 1970, to "src/a.ts": tells it. EX-54: `f` moves a folder that holds "a.ts" to "src/drafts": tells `src/drafts/a.ts`.
3. EX-41. The branch `side` holds a commit that changes "src/a.ts", and `main` a later one that changes another file. On a new branch from `main` each time, `f` is `checkout -q side`, `merge -q --no-edit side`, `rebase -q side`, `cherry-pick <the commit>`, `reset -q --hard side` and `pull -q --no-rebase --no-edit . side`: nothing for each. EX-67, `merge -q --squash side`: tells `src/a.ts`. EX-55, `stash pop -q` of a change of "src/a.ts" stashed before the wait: tells it.
4. EX-42: a merge of two versions of "src/a.ts" stopped at a conflict, and `f` writes "src/a.ts": nothing.
5. EX-38: ".git/HEAD" of P holds `nonsense` and `f` writes "src/a.ts": exit code 2 and stderr is one line, UNCHECKED(P) and then a text with `not a git repository`. EX-63: the same in a repository with no "docs/PRODUCT.md": nothing. EX-38 for one folder: P with "bad/.git", a file that holds `nonsense`; `f` writes "bad/a.ts" and "src/a.ts": exit code 2, one line UNCHECKED(P), then an empty line and the block of P, which tells `src/a.ts`. EX-60: the files of `chain(5)` in a folder that is in no repository: nothing.
6. EX-68: ".scriptorium/config.json" of P holds `{`, written before the wait. `f` writes "docs/x.md": nothing. `f` writes "src/a.ts": exit code 2 and one line, UNCHECKED(P) and `.scriptorium/config.json: not valid JSON`.
7. EX-64: the input is the text `{` and the folder of the process is P: exit code 2 and one line that starts with UNCHECKED(P). The same in a format 1 project, in a repository with no project, and in a folder in no repository: nothing.

## Build
1. An error thrown by `changedSince`, or while a project is judged (`projectOf`, `readFormat`, `chainState`, `commitRefusals`), is a failure of that worktree: one line, `Scriptorium: the files that command changed in <worktree> were not checked: <message of the error>`, once for each worktree, with the first error. The message is trimmed, and each run of line ends in it, with the white space around it, becomes one space, so that it stays one line. What the other projects gave is still told: a path for which `projectOf` throws is left out, as a file and as a row, and the rest is still grouped and judged; an error of `readFormat`, `chainState` or `commitRefusals` leaves out that project whole. The lines of failures come first, one under the other, then an empty line and the blocks of SPEC-04-10.
2. `cwd` is that of the input, or `process.cwd()` when it gives none. A failure is told only when it counts for `cwd` or for that worktree. It counts for a folder when `worktreesNamed("", folder)` is not empty and the project of the folder, `projectOf(join(folder, "x"))`, exists and its pin is 2 or more or cannot be read. When `projectOf` or git throws while this is asked, it counts.
3. Input that cannot be parsed is a failure of `process.cwd()`, under the same condition, with the message of the parser. Any other error of the hook is a failure of `cwd`.
4. The pin is read only when a `gated` file is there to judge, so a broken configuration says nothing for a command that changed only documents.
5. Exit 2 when a line of a failure is printed, also with no refusal. No branch on the operating system. Leave `bun test test/hook-shell.test.ts`, `bun run typecheck` and `bun run format:check` passing.

## Done when
`bun test test/hook-shell-git.test.ts --timeout 180000 && bun test test/mutation.test.ts test/borders.test.ts test/no-system-branches.test.ts --timeout 120000`

## Out of scope
A failure in one of several worktrees, with the paths that the command names (SPEC-04-12). Input that cannot be parsed at the end of a turn (SPEC-04-14).

## Open questions
None.
