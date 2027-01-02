# SPEC-04-12: The shell check looks where the command points, and the plugin starts it

Status: Approved (2027-01-02)
Approval: content A7tlMq3c2FUU; rests on ../tp/TP-04-gate-before-code.md nfjz9Pce0K5z
Rests on: ../tp/TP-04-gate-before-code.md
Blocked by: SPEC-04-11, SPEC-04-17

## Summary
`scripts/hook-shell.ts` looks also in the worktree of each path that the command names, only in worktrees of the repository of the project of the session, judges no worktree with more than 1,000 changed files, leaves a version bump alone as the commit check does, and `hooks/hooks.json` starts it after each shell command, in the background. Last of the three specs of step B-4 of TP-04.

Last change: 2026-12-30, only the repository of the session's project is read, and more than 1,000 changed files are not judged (R-148, R-149; EX-80 to EX-82)

## Rows
Quoted from: ../frd/FRD-04-gate-before-code.md

| EX-31 | RULE-6 | boundary | A changeset waits and no spec lists package.json | a shell command makes the version bump: it changes package.json, CHANGELOG.md and .claude-plugin/plugin.json and deletes the changeset | nothing is told: a commit of a version bump is not refused either |
| EX-33 | RULE-6 | negative | The session is in the main checkout, and an approved spec lists src/a.ts there but not in the worktree .claude/worktrees/w | a shell command that names .claude/worktrees/w by its path, whole, from the session folder or from the home folder with ~, with either slash, in quotes or with a backslash before each space, and on Windows also as /c/repo/.claude/worktrees/w or under /tmp/, writes src/a.ts in it and ends | the agent is told "src/a.ts: no approved spec names it in its Files table", with the folder of the worktree |
| EX-34 | RULE-6 | boundary | The session is in the main checkout and no spec lists src/a.ts | a shell command writes src/a.ts in a worktree whose path it builds from a variable, so that no path of it stands in the command | nothing is told; the check at commit time refuses it (EX-9) |
| EX-51 | RULE-6 | positive | The plugin is installed | its hook configuration is read | the shell check runs when a command of Bash, PowerShell or Monitor ends, worked or failed, and the agent does not wait for it; it also runs at the end of a turn, and there the agent waits; the start hook runs at every start of a session |
| EX-56 | RULE-6 | boundary | docs/requests/REQ-9-x.md, not yet committed, was written an hour ago, src/old.ts was deleted an hour ago, a changeset waits and no spec lists package.json | a shell command makes the version bump of EX-31 | nothing is told: the older changes are not judged with the bump |
| EX-66 | RULE-6 | boundary | A changeset waits and no spec lists package.json | one shell command makes the version bump of EX-31 and commits it | nothing is told |
| EX-72 | RULE-6 | boundary | No spec lists src/a.ts, and git fails in another worktree of the same project | a shell command that names a path of that worktree writes src/a.ts and ends | the agent is told "src/a.ts: no approved spec names it in its Files table", and also that the files of the other worktree were not checked |
| EX-74 | RULE-6 | boundary | A command changed package.json and CHANGELOG.md and deleted the changeset, nothing is committed, and no spec lists .claude-plugin/plugin.json | a second shell command changes .claude-plugin/plugin.json to the new version | nothing is told: both commands are one version bump |
| EX-79 | RULE-6 | boundary | The session is on a disk of the computer, and no spec lists src/a.ts of a project that is on a network share, nor src/b.ts of the project of the session | a shell command that names the first project by its path on the share, //nas/repos/app, writes both files and ends | the agent is told "src/b.ts: no approved spec names it in its Files table" and nothing of src/a.ts, and no server is called: in the text of a command a comment such as //components/Button reads as the name of one |
| EX-80 | RULE-6 | negative | The session is in a project, and a folder of it, evil/, is a repository of its own whose git configuration names a program to run | a shell command that names evil/ ends | the program is not run and nothing is told of the files of evil/ |
| EX-81 | RULE-6 | boundary | The session is in a project, and no spec of another project, in a repository of its own, lists src/a.ts there | a shell command that names that project by its path writes its src/a.ts and ends | nothing is told; the check at commit time of that project refuses it |
| EX-82 | RULE-6 | boundary | No spec lists any file under gen/ | a shell command leaves 1,001 new files under gen/ and ends | the agent is told that the files that command changed in that worktree were not checked, since more than 1,000 changed |

## Files
| Path | Create or change | Holds |
|---|---|---|
| `scripts/hook-shell.ts` | Create or change | SPEC-04-10 creates it; this run adds the worktrees of the command and which of them are read (EX-33, EX-34, EX-72, EX-79, EX-80, EX-81), the limit of files (EX-82) and the rows of a bump (EX-31, EX-56, EX-66, EX-74) |
| `hooks/hooks.json` | Change | The entries of `PostToolUse` and `PostToolUseFailure`: the first part of EX-51, when a command ends |
| `scripts/mutation.ts` | Change | `"test/hook-shell-where.test.ts"` added to the list of `"scripts/hook-shell.ts"` in the `MAP` |
| `test/gate-project.ts` | Change | `hook` takes `project`, and `shell` takes `tmp` and `project` and passes them on |
| `test/hook-shell-where.test.ts` | Create | The cases under Test cases (every row) |

## Reuses
- `scripts/pre-commit.ts` `releaseBump`: what a version bump is. `commitRefusals(root, rows, files, state)` of the same file asks it (SPEC-04-9).
- Built by earlier specs: `worktreesNamed` and `changedSince` of src/shell/index.ts (SPEC-04-7, SPEC-04-8) and `sharesRepository` (SPEC-04-17); the helpers of test/gate-project.ts, with `shell` and `tells` (SPEC-04-6, SPEC-04-10).

## Tests first
EX-31, EX-33, EX-34, EX-51, EX-56, EX-66, EX-72, EX-74, EX-79 to EX-82, as the cases below in `test/hook-shell-where.test.ts`, written before the code, each under a comment `// covers: chain/FRD-04/EX-n` with the id it names. Of EX-51 this run proves the part about shell commands; SPEC-04-14 adds the end of a turn and SPEC-04-15 the start of a session. Before the build every case fails but those of EX-34, EX-79 and EX-80, of EX-81 the two that expect nothing, and of EX-82 the half with 1,000 files.

## Test cases
This run makes `shell` of test/gate-project.ts `shell(cwd, f, more, tmp, project)`, which passes `tmp` and `project` to `hook`. `hook` takes `project`: it gives the process `CLAUDE_PROJECT_DIR` with that value, and without `project` it takes `CLAUDE_PROJECT_DIR` out of the environment, so that one of the machine does not count. P, `shell`, "tells X" and "nothing" are those of SPEC-04-10; "names C" means `tool_input: { command: C }`. V is P that also holds "package.json", "CHANGELOG.md", ".claude-plugin/plugin.json", "src/old.ts" and ".changeset/x.md" in its commit. `bump` writes a new text in the first three and deletes ".changeset/x.md".
1. EX-33. P with ".claude/" in ".gitignore", a worktree W at ".claude/worktrees/w" (`git worktree add -q`), and then an approved spec for "src/a.ts" written only in P, not committed. From P, `f` writes "src/a.ts" in W and the command names, one run each: `cd .claude/worktrees/w && echo x > src/a.ts`; `echo x > "<W>/src/a.ts"`; `echo x > .claude\worktrees\w\src\a.ts`; and, for a second worktree at ".claude/worktrees/my w" (with `-b my-w`) where `f` then writes, `echo x > .claude/worktrees/my\ w/src/a.ts`, with a backslash before the space. Each tells `src/a.ts`, with the folder of that worktree, with forward slashes, and `:` in the first line. EX-34: `cd $W && echo x > src/a.ts`: nothing.
2. EX-72. From the P of case 1, with its worktree W and ".git/worktrees/w/HEAD" of P holding `nonsense`, `f` writes "src/b.ts" in P and the command names `ls .claude/worktrees/w`: exit code 2, the first line is the failure of W, `Scriptorium: the files that command changed in <W> were not checked: `, and then it tells `src/b.ts` of P. Two worktrees and one project: P has the submodule "vendor/lib", with no "docs/PRODUCT.md" (`git -c protocol.file.allow=always submodule add -q <another repository> vendor/lib`, committed); the command names `cd vendor/lib && make` and `f` writes "vendor/lib/a.ts" and "src/b.ts": one block for P with `src/b.ts` and then `vendor/lib/a.ts`.
3. EX-31, V, `f` is `bump`: nothing. EX-66, `f` is `bump`, `git add -A` and `git commit`: nothing. With "src/old.ts" deleted too in that commit: tells `package.json`, since a bump deletes only changesets. With `f` writing "package.json" alone: tells it.
4. EX-56. In V, before the wait, "docs/requests/REQ-9-x.md" is written and "src/old.ts" deleted; `f` is `bump`: nothing.
5. EX-74. In V, before the wait, "package.json" and "CHANGELOG.md" are written and ".changeset/x.md" deleted; `f` writes ".claude-plugin/plugin.json": nothing. The same with the project in the folder "app" of its repository, every path under "app/", and "app/sub/package.json" written before the wait too: nothing, since a row counts only at its exact place in its project.
6. EX-51. "hooks/hooks.json" holds, in `PostToolUse` and in `PostToolUseFailure`, one entry whose `matcher`, cut at `|` and sorted, is Bash, Monitor, PowerShell, with one hook: `type` `command`, `command` `bun`, `args` `["${CLAUDE_PLUGIN_ROOT}/scripts/hook-shell.ts"]`, `asyncRewake` `true`. The entry of `hook-doc-check.ts` is as before.
7. EX-79. From P, `f` writes "src/b.ts" and the command names `echo x > //nohost1/repos/app/src/a.ts; echo '//nohost2/Button //nohost3/Icon' > src/b.ts`: tells `src/b.ts` and does not hold `src/a.ts`, and that call of the hook takes at most 4 seconds more than the same one with the command `x`: each of those names would cost 2.7 on Windows.
8. EX-80. P has a folder "evil" with its own `git init`, one commit, and `core.fsmonitor` set to a program that writes the file MARK outside P (two lines, `#!/bin/sh` and `echo ran > "<MARK with forward slashes>"`, mode 0o755; the value is the path of the program with forward slashes, inside double quotes, as in case 4 of SPEC-04-17). The command names `ls evil/` and `f` writes "evil/b.ts": nothing, and there is no MARK.
9. EX-81. Q is a second project as P. From P, `f` writes "src/a.ts" of Q and the command names it by its path: nothing. The same with `project` Q and `cwd` P: tells `src/a.ts` with the folder of Q. With `project` a new folder in no repository: nothing.
10. EX-82. From P, `f` writes 1,001 new files under "gen/": exit code 2 and the line `Scriptorium: the files that command changed in <P with forward slashes> were not checked: more than 1,000 files changed`, and no file is named. With 1,000 files in a new P: the block of P, with 10 files and `and 990 more files`.
11. EX-72 with another repository as `cwd`: P has the own repository "evil" of case 8, `cwd` is P/evil and `project` P, ".git/HEAD" of P holds `nonsense`, `f` writes "src/a.ts" in P and the command names `echo x > ../src/a.ts`: the line of a failure for P, and there is no MARK.

## Build
1. The worktrees are those of `worktreesNamed(command, cwd)` for which `sharesRepository(worktree, project)` is true, looked at in that order, each by itself; `project` is the environment variable `CLAUDE_PROJECT_DIR`, or `cwd` when it is unset or empty. Nothing is run and nothing is said for another worktree. When the `files` of the items of one worktree hold more than 1,000 different paths, none of them is judged: it is a failure of that worktree with the text `more than 1,000 files changed`. Whether a failure is told is asked of `cwd` only when its worktree is one that is read, and else of `project`. An error that `sharesRepository` throws is one failure, told once for `project`, and no worktree is read. One project may have files in two of them, as with a submodule: it still gets one block, with one list of 10 and one count. An error while that project is judged is a failure of each worktree that gave it a file.
2. The rows for `commitRefusals`: of one item of `changedSince`, those whose path belongs, by `projectOf`, to the project that is judged, each as `<letter>\t<path relative to that project>`. The items after the first are commits: they give all of them. Of the first item, the one that is not committed, a row stays when its path is in `files` of that item with a time not before the `since` of the command, or when it is exactly one of `RELEASE_BUMP_FILES` or `.changeset/<name>.md` once relative to its project.
3. `hooks.json`: a second entry in `PostToolUse`, and `PostToolUseFailure` new with the same one: matcher `Bash|PowerShell|Monitor`, and the hook of case 6. `asyncRewake` starts it in the background, and exit code 2 brings its text to the agent.
4. Add `.changeset/shell-meets-the-gate.md`, a minor: code written from the shell in the repository of the session is judged by the same rule as an edit, right after the command, and the agent is told; nothing is undone and no command waits. The changeset adds that another repository is left to its commit check, and that more than 1,000 changed files are not judged. No branch on the operating system. Leave `bun test test/hook-shell.test.ts test/hook-shell-git.test.ts --timeout 180000`, `bun run typecheck` and `bun run format:check` passing.

## Done when
`bun test test/hook-shell-where.test.ts --timeout 180000 && bun test test/mutation.test.ts test/borders.test.ts test/no-system-branches.test.ts --timeout 120000`

## Out of scope
Commands in the background and the end of a turn (SPEC-04-14). The rule told at the start (SPEC-04-15), without which this is not released.

## Open questions
None.
