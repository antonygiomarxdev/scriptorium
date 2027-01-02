# SPEC-04-14: The shell check follows a command in the background

Status: Approved (2027-01-02)
Approval: content Iuduc0xq7ycM; rests on ../tp/TP-04-gate-before-code.md nfjz9Pce0K5z
Rests on: ../tp/TP-04-gate-before-code.md
Blocked by: SPEC-04-12, SPEC-04-13

## Summary
While a command that the session started runs in the background, `scripts/hook-shell.ts` looks again at its worktrees after each later command of the agent and at the end of each turn, and tells each file it finds that way once. The end of a turn is held at most once. Step B-6 of TP-04.

Last change: 2026-12-30, the worktrees of a command and of a note are read only when they are of the repository of the session's project (R-148)

## Rows
Quoted from: ../frd/FRD-04-gate-before-code.md

| EX-43 | RULE-7 | negative | No spec lists src/a.ts, and the agent started a command in the background that writes src/a.ts a minute later | the agent runs another command, which names no path, after src/a.ts was written | the agent is told "src/a.ts: no approved spec names it in its Files table" when that other command ends |
| EX-44 | RULE-7 | negative | No spec lists src/a.ts, and a command in the background wrote it after the last command of the agent | the agent ends its turn | the agent is told "src/a.ts: no approved spec names it in its Files table" before the turn ends; when it ends the turn again, nothing is told and the turn ends |
| EX-45 | RULE-7 | positive | The session started no command in the background, and another session writes src/b.ts, which no spec lists, in the same folder between two commands | the agent ends its turn | nothing is told and the turn ends |
| EX-51 | RULE-6 | positive | The plugin is installed | its hook configuration is read | the shell check runs when a command of Bash, PowerShell or Monitor ends, worked or failed, and the agent does not wait for it; it also runs at the end of a turn, and there the agent waits; the start hook runs at every start of a session |
| EX-57 | RULE-7 | boundary | No spec lists src/gen.ts, and a command in the background writes it again after each command of the agent has ended | the agent runs two more commands and then ends its turn | the agent is told "src/gen.ts: no approved spec names it in its Files table" after the first of them, and not after the second nor at the end of the turn |
| EX-69 | RULE-7 | negative | No spec lists src/gen.ts, and a command that the agent started in the background wrote it | a command of a subagent that names no path ends, and then the agent ends its turn | the subagent is told nothing and the agent is told "src/gen.ts: no approved spec names it in its Files table" |
| EX-70 | RULE-7 | boundary | The turn was held for src/a.ts, and then the command in the background wrote src/c.ts, which no spec lists, and ended | the agent ends the turn again, and later ends its next turn | the first of these turns ends, and in the next one the agent is told "src/c.ts: no approved spec names it in its Files table" |
| EX-75 | RULE-7 | boundary | A command of the session runs in the background, and another session writes src/b.ts, which no spec lists, in the same folder between two commands | the agent ends its turn, and then ends it again | the agent is told "src/b.ts: no approved spec names it in its Files table" the first time, with the words to go on when another session changed the file, and the second time the turn ends |
| EX-76 | RULE-7 | boundary | A command in the background names the worktree .claude/worktrees/w, and a later command removed that worktree | the agent runs another command and ends its turn | nothing is told and the turn ends |

## Files
| Path | Create or change | Holds |
|---|---|---|
| `scripts/hook-shell.ts` | Create or change | SPEC-04-10 creates it; this run adds the notes and the argument `stop` (every row but EX-51) |
| `hooks/hooks.json` | Change | A second hook at `Stop`: the part of EX-51 about the end of a turn |
| `scripts/mutation.ts` | Change | `"test/hook-shell-background.test.ts"` added to the list of `"scripts/hook-shell.ts"` in the `MAP` |
| `test/hook-shell-background.test.ts` | Create | The cases under Test cases (every row) |

## Reuses
- `scripts/paths.ts` `samePath`: to compare two worktrees. `scripts/hook-stop.ts` `runChanged`: the other hook of the end of a turn, which stays as it is.
- Built by earlier specs: `readNotes`, `writeNote`, `dropNotes` of src/shell/index.ts (SPEC-04-13); the look, the judging, the texts and the line of a failure of scripts/hook-shell.ts (SPEC-04-10 to SPEC-04-12); `shell` and `tells` of test/gate-project.ts.

## Tests first
EX-43, EX-44, EX-45, EX-51, EX-57, EX-69, EX-70, EX-75, EX-76, as the cases below in `test/hook-shell-background.test.ts`, written before the code, each under a comment `// covers: chain/FRD-04/EX-n` with the id it names. Of EX-51 this run proves the part about the end of a turn. Before the build every case but 2 and 12 fails.

## Test cases
P is `repo(chain(5))` and T a new folder that every call of the hook gets as `tmp`, both new in each case. `run(f, more)` is `shell(P, f, more, T, P)`, of SPEC-04-12. BG is `{ tool_response: { backgroundTaskId: "b" } }`. `end` also gives `project: P`. `end(more)` is `hook("hook-shell.ts", { session_id: "s", cwd: P, background_tasks: [{ type: "shell" }], ...more }, { args: ["stop"], tmp: T })`. `later(file)` waits 700 ms, writes the file in P as the process in the background would, and waits 700 ms. "Tells X" and "nothing" are those of SPEC-04-10. NOTES is the folder "scriptorium-shell/s" of T.
1. EX-43. `run(nothing, BG)`: nothing, and NOTES holds one file. `later("src/a.ts")`, then `run(nothing)`: tells `src/a.ts`. The same when the second command has a folder in no repository as `cwd`. The same, each with a new P and T, when the first command has `tool_input: { command: "x", run_in_background: true }`, and when its `tool_name` is `Monitor`.
2. EX-45, no command in the background, `run(nothing, { tool_input: { command: "x", run_in_background: false } })`: `later("src/b.ts")`, then `end()`: nothing, and T is still empty.
3. EX-57. After case 1 up to the telling: `later("src/a.ts")`, `run(nothing)`: nothing; `later("src/a.ts")`, `end()`: nothing. But `run` with `f` writing "src/a.ts": tells it, since it changed during that command.
4. EX-44 and EX-70. `run(nothing, BG)`, `later("src/a.ts")`, `end()`: tells it. `later("src/c.ts")`, `end({ stop_hook_active: true, background_tasks: [] })`: nothing, and NOTES is still there. `end({ background_tasks: [{ type: "subagent" }] })`: tells `src/c.ts` and not `src/a.ts`, and NOTES is gone. `later("src/d.ts")`, `end()`: nothing.
5. EX-75. `run(nothing, BG)`, `later("src/b.ts")`, `end()`: tells it, with `If the owner or another session changed a file, leave it and go on.`; `end({ stop_hook_active: true })`: nothing.
6. EX-69. `run(nothing, BG)`, `later("src/gen.ts")`, `run(nothing, { agent_id: "x" })`: nothing; `end()`: tells it. A subagent that starts one itself, `run(nothing, { ...BG, agent_id: "x" })` with a new P and T: NOTES holds one file.
7. EX-76. P has the worktree ".claude/worktrees/w". `run(nothing, { ...BG, tool_input: { command: "ls .claude/worktrees/w" } })`: NOTES holds two files. `git worktree remove` of it, then `run(nothing)` and `end()`: nothing for both.
8. EX-43, a look that fails. `run(nothing, BG)`, `later("src/a.ts")`, ".git/HEAD" of P set to `nonsense`, `run(nothing)`: exit code 2 with the line of a failure. ".git/HEAD" put back, `run(nothing)`: tells `src/a.ts`, since the note kept its time. EX-44, input that cannot be parsed, `{` with `args: ["stop"]` and P as the folder of the process: exit code 0, and the line of a failure on stderr; with a folder in no repository: nothing. EX-36 at the end: with the pin at 1 and then `later("src/e.ts")`, `end()` prints the warning for `src/e.ts` and exits 0, and the next `end()` gives nothing.
9. EX-43, a version bump beside a command in the background. P with "package.json", "CHANGELOG.md", ".claude-plugin/plugin.json" and ".changeset/x.md" in its commit: `run(nothing, BG)`, `later("docs/x.md")`, and `run` with `f` writing the first three and deleting the last: nothing, and `end()`: nothing. The same with `later("src/a.ts")` in place of the document: tells `src/a.ts` and none of the three.
10. EX-43, a note that cannot be written: "scriptorium-shell" of T is a file. `run` with BG and `f` writing "src/a.ts": exit code 2, `Scriptorium: the command in the background in <P with forward slashes> will not be followed: ` in the first line, and then it tells `src/a.ts`.
11. EX-51. In "hooks/hooks.json" the one entry of `Stop` has two hooks: that of `hook-stop.ts` as before, and `args` `["${CLAUDE_PLUGIN_ROOT}/scripts/hook-shell.ts", "stop"]` with no `asyncRewake`.
12. A note of another repository, Q being `repo(chain(5))`: `writeNote("s", { worktree: Q, since: 0, told: [] })`, with TEMP, TMP and TMPDIR of the test's process set to T around it and around the read of the note, then "src/a.ts" of Q is written: `run(nothing)` and `end()` give nothing, and after `run` the `since` of that note is still 0.
13. EX-43, too many files: `run(nothing, BG)`, 1,001 new files under "gen/", `run(nothing)`: exit code 2 with the line of SPEC-04-12 for more than 1,000 files. Then `later("src/a.ts")`, `run(nothing)`: tells `src/a.ts`.

## Build
1. A command is in the background when its input has `tool_input.run_in_background` with the value `true`, a `tool_response.backgroundTaskId` or the `tool_name` Monitor. As soon as `sharesRepository` has said which of its worktrees are read (2), and before any other git call, write for each of those that has no note yet `{ worktree, since: <the since of SPEC-04-10>, told: [] }`, also for a subagent, which the input names in `agent_id`. A note that is there is left as it is. When `sharesRepository` throws, no note is written or changed, and its failure is all that is said; at `stop` the `dropNotes` of step 5 is still called. When `writeNote` throws here, one more line goes with the lines of failures of SPEC-04-11, after them, under the same condition on the folder: `Scriptorium: the command in the background in <worktree> will not be followed: <message of the error>`. With that line the exit code is 2. The rest goes on in any case, and in step 4 an error of `writeNote` is passed over with nothing told: the note that is there stays and still follows the command. An input with no `tool_input.command`, but for `stop`, still ends first with exit code 0, as SPEC-04-10 says: no note and no look.
2. The worktrees of a command are those that SPEC-04-12 reads, and of the notes only those for which `sharesRepository` is true with the same project: no note is written for another worktree, and a note of another is left as it is and nothing is run there. After a command of the agent, look at its worktrees and at those of the notes, also when the command has none of its own, each once (`samePath`), from the earlier of its own `since` and that of the note. A subagent looks only at the worktrees of its command, from its own `since`, and changes no note that exists.
3. A file whose time is before the `since` of the command, so that only the note brings it, is left out when `told` holds it. At `stop` there is no command, so that holds for every file. Such a file is judged, but it does not turn a version bump into something else: its row goes to `commitRefusals` only when its path is one of `RELEASE_BUMP_FILES` or `.changeset/<name>.md`, as SPEC-04-12 says for any older change. That is for the rows that are not of a commit, and at `stop` for all of these; a commit still gives all its rows.
4. After a look of the agent, for each worktree with a note: read the notes again. When that note is gone, write none. Else write it with the later of its `since` and `began`, or its `since` unchanged when the look or the judging failed, other than by the limit of 1,000 files of SPEC-04-12, and with `told` joined with each file of this look that was refused or warned about, also those only in the count; paths relative to the worktree.
5. `stop`: with `stop_hook_active`, or with no note, exit 0 before anything else is read. Look at each note, tell, and update the notes as above. When no entry of `background_tasks` has a `type` other than `subagent`, call `dropNotes` in place of updating, also after a failure. Input that cannot be parsed is printed as the line of a failure, under the condition of SPEC-04-11, and the exit code is 0. A refusal or a failure exits 2, which holds the turn; warnings alone exit 0.
6. An input with no `session_id` has no notes. Add `.changeset/shell-background.md`, a minor: a command in the background is followed until it ends, and each file it leaves without a spec is told once. No branch on the operating system. Leave the other tests of `hook-shell.ts`, `bun run typecheck` and `bun run format:check` passing.

## Done when
`bun test test/hook-shell-background.test.ts --timeout 180000 && bun test test/mutation.test.ts test/borders.test.ts test/no-system-branches.test.ts --timeout 120000`

## Out of scope
The rule told at the start of a session (SPEC-04-15). A folder that gets a new file and is then moved between two looks: with a note the time goes from look to look, so this is the first of the three cases that FR-CHAIN-04-11 leaves to the commit check.

## Open questions
None.
