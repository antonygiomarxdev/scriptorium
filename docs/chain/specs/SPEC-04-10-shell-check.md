# SPEC-04-10: The shell check in the folder of the session

Status: Approved (2026-12-29)
Approval: content -e3EOSIME_Ru; rests on ../tp/TP-04-gate-before-code.md IDammMUf_UGC
Rests on: ../tp/TP-04-gate-before-code.md
Blocked by: SPEC-04-6, SPEC-04-8, SPEC-04-9

## Summary
`scripts/hook-shell.ts` reads what Claude Code tells a hook after a shell command, asks which files changed in the worktree of the session while it ran, and tells the agent the ones the gate refuses. The plugin does not start it yet. First of the three specs of step B-4 of TP-04.

Last change: 2026-12-24, first draft

## Rows
Quoted from: ../frd/FRD-04-gate-before-code.md

| EX-26 | RULE-6 | negative | No spec lists src/a.ts | a shell command of the agent writes src/a.ts and ends | the agent is told "src/a.ts: no approved spec names it in its Files table", the project folder, to stop writing code, to leave the files as they are, that only the owner approves, and to go on when the owner or another session changed the file; src/a.ts stays as the command left it |
| EX-27 | RULE-6 | positive | An approved spec lists src/a.ts in Files and every row it quotes has a test | a shell command writes src/a.ts and ends | nothing is told |
| EX-28 | RULE-6 | positive | No spec lists any file | a shell command writes docs/x.md, test/a.test.ts, .changeset/x.md and .scriptorium/config.json and ends | nothing is told: a commit of them is not refused either |
| EX-29 | RULE-6 | negative | No spec lists src/a.ts | a shell command writes src/a.ts and then ends with exit code 3 | the agent is told "src/a.ts: no approved spec names it in its Files table" |
| EX-32 | RULE-6 | negative | No spec lists src/a.ts | a shell command of a subagent writes src/a.ts and ends | the subagent is told "src/a.ts: no approved spec names it in its Files table" |
| EX-35 | RULE-6 | boundary | No spec lists any of the 12 files src/f01.ts to src/f12.ts | one shell command writes the 12 files and ends | the agent is told the first 10 and then "and 2 more files" |
| EX-36 | RULE-6 | boundary | A format 1 project and no spec lists src/a.ts | a shell command writes src/a.ts and ends | the shell check prints "WARN (format 2):" with the refusal text, as the edit hook does in EX-12, and does not ask the agent to stop |
| EX-37 | RULE-6 | boundary | A project has no docs/PRODUCT.md | a shell command writes src/a.ts and ends | nothing is told |
| EX-39 | RULE-7 | positive | src/b.ts, which no spec lists, was already changed a minute before the command started | a shell command that takes 1 second writes docs/x.md and ends | nothing is told |
| EX-52 | RULE-6 | negative | An approved spec lists src/a.ts and quotes FRD-01 EX-4, which no test covers | a shell command writes src/a.ts and ends | the agent is told "write the tests first: FRD-01/EX-4" |
| EX-53 | RULE-7 | positive | Git ignores the folder dist/ | a shell command writes dist/x.js and ends | nothing is told |
| EX-58 | RULE-8 | boundary | The root of the repository has no docs/PRODUCT.md, the folder app/ has one, and no spec of app/ lists src/a.ts | a shell command writes app/src/a.ts and ends | the agent is told "src/a.ts: no approved spec names it in its Files table", with the folder app/ |

## Files
| Path | Create or change | Holds |
|---|---|---|
| `scripts/hook-shell.ts` | Create | The hook under Build (every row) |
| `scripts/mutation.ts` | Change | `"scripts/hook-shell.ts": ["test/hook-shell.test.ts"]`, after the line of `"scripts/hook-gate.ts"` in the `MAP` |
| `.changeset/shell-check.md` | Create | An empty changeset, the two lines `---` and `---`: nobody notices this step |
| `test/gate-project.ts` | Create or change | SPEC-04-6 creates it; this run adds `shell` and `tells`, for the later specs too |
| `test/hook-shell.test.ts` | Create | The cases under Test cases (every row) |

## Reuses
- `scripts/format.ts` `gate`, `readFormat`; `scripts/gate.ts` `chainState`; `scripts/paths.ts` `toPosix`. The shape of `scripts/hook-gate.ts`: input on stdin, text on stderr, exit code 2 to tell the agent.
- Built by earlier specs: `projectOf(abs)` of scripts/hook-doc-check.ts and the helpers of test/gate-project.ts (SPEC-04-6); `worktreesNamed` and `changedSince` of src/shell/index.ts (SPEC-04-7, SPEC-04-8); `commitRefusals`, `gated` and `RELEASE_BUMP_FILES` of scripts/pre-commit.ts (SPEC-04-9).

## Tests first
EX-26, EX-27, EX-28, EX-29, EX-32, EX-35, EX-36, EX-37, EX-39, EX-52, EX-53, EX-58, as the cases below in `test/hook-shell.test.ts`, written before the code, each under a comment `// covers: chain/FRD-04/EX-n` with the id it names. The file fails before the build because the hook does not exist. No test starts `claude`.

## Test cases
`shell(cwd, f, more)` waits 1,700 ms, notes the time, runs `f`, and returns `hook("hook-shell.ts", { session_id: "s", cwd, tool_name: "Bash", tool_input: { command: "x" }, duration_ms: <the ms that f took>, ...more })`. P is `repo(chain(5))`. "Tells X", in the code `tells(r, "X")`, which gives a boolean, means exit code 2 and `X: no approved spec names it in its Files table` on stderr; "nothing" means exit code 0 and nothing printed.
1. EX-26, `f` writes "src/a.ts" and then waits 1 second (`Bun.sleepSync`): exit code 2, nothing on stdout, and stderr is exactly the first text of Build, with P as `realpathSync.native` gives it, with forward slashes, and the one line that `gateFile` gives without its tag; the file keeps its text. EX-32: the same with `agent_id: "x"`. EX-29: the same with `hook_event_name: "PostToolUseFailure"`.
2. EX-35, `f` writes "src/f12.ts" down to "src/f01.ts": f01 to f10 in that order, no f11, then the line `and 2 more files`.
3. EX-27, EX-52. P whose FRD has the rows `| EX-4 | RULE-1 | positive | a | b | c |` and the same with EX-5, a test file with `// covers: a/FRD-01/EX-5` (written as two joined texts, so that the trace of this repository does not count it), an approved spec for "src/ok.ts" that quotes EX-5 and one for "src/t.ts" that quotes EX-4. Writing "src/ok.ts": nothing. Writing "src/t.ts": exit code 2 and `src/t.ts: write the tests first: FRD-01/EX-4`.
4. EX-28, EX-53. P with ".gitignore" `dist/`. Writing "docs/x.md", "test/a.test.ts", ".changeset/x.md", ".scriptorium/config.json" with the pin as before and a space more, and "dist/x.js": nothing.
5. EX-39. "src/b.ts" is written before the wait and `f` writes "docs/x.md" and then waits 1 second: nothing.
6. EX-36, `repo(chain(1))`, writing "src/a.ts": exit code 0 and stderr is exactly the second text of Build.
7. EX-37, a repository with no "docs/PRODUCT.md", writing "src/a.ts": nothing.
8. EX-58, a repository with the files of `chain(5)` in the folders "app" and "lib" and those of `chain(1)` in "old": from its root, writing "lib/src/z.ts", "app/src/a.ts", "app/docs/n.md", "old/src/o.ts" and "b.ts": the block of `<root>/app` with `src/a.ts`, that of `<root>/lib` with `src/z.ts`, "Stop writing code now" once, and the warning of `<root>/old`, each after an empty line; neither "b.ts" nor "docs/n.md". The same from "app" as `cwd`.
9. EX-26, other inputs. `f` writes "src/a.ts" and the input has no `tool_input.command`, as a Monitor that watches an address: nothing. The input has no `duration_ms`, and the hook starts right after "src/c.ts" is written: tells `src/c.ts`.

## Build
```text
Scriptorium: the gate refuses these changes. A shell command made them in <project folder>:
<the text of each file>
and <n> more files

Stop writing code now and leave the files as they are. Do first what each line asks: a spec or a request is shown to the owner and waits for the approval, and only the owner approves. If the owner or another session changed a file, leave it and go on.
```
```text
Scriptorium warning, nothing to do now. A shell command made these changes in <project folder>:
WARN (format <n>): <the text of each file>
```
1. `began` is `Date.now() - performance.now()`. `since` is `began` less `duration_ms`, 0 when the input has none, less 500; `until` is `began`. `cwd` is that of the input, or `process.cwd()` when it gives none. The worktrees are `worktreesNamed("", cwd)`. With none, or with no `tool_input.command` that is a text, exit 0.
2. For each item of `changedSince(worktree, since, until, [...RELEASE_BUMP_FILES])`: put its `files` in groups by `projectOf`, each path made relative to its project, with forward slashes. Leave out a file in no project and one that is not `gated`. For a group with a file left, read the pin with `readFormat` and then the chain with `chainState`, once for each project, and pass each file alone through `commitRefusals(project, [], [file], state)` and `gate`.
3. Print to stderr, one block for each project, in the order of the project folders. A file stands once in its project, also when two items hold it. Sort the files by path, as `.sort()` does, and show 10; the line with the count of the rest comes only when there are more. "Stop writing code now" comes once, after the last block of refusals. Warnings come after it, or alone, in blocks of their own with their own 10 and count. An empty line stands between any two of these parts. Folders are printed with forward slashes.
4. Exit 2 when a refusal is printed, and else 0. The hook writes no file and never waits. No branch on the operating system. Leave `bun run typecheck` and `bun run format:check` passing.

## Done when
`bun test test/hook-shell.test.ts --timeout 120000 && bun test test/mutation.test.ts test/borders.test.ts test/no-system-branches.test.ts --timeout 120000`

## Out of scope
What it says when it cannot look, and the changes that git makes (SPEC-04-11). The paths that the command names, a version bump, and `hooks.json` (SPEC-04-12). Commands in the background (SPEC-04-14).

## Open questions
None.
