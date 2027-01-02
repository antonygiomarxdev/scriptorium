# Technical Proposal: The gate before code edits

Status: Approved (2027-01-02)
Approval: content nfjz9Pce0K5z; rests on ../frd/FRD-04-gate-before-code.md C4Ipo4jmCbm8; rests on ../../tp/TP.md P_6uwzV11KDy

## Summary

After each shell command a hook, `scripts/hook-shell.ts`, asks git which files differ or were committed and keeps those whose change time falls inside the command. It judges them with the rule of the commit check, moved to one shared function.
It runs git only in the worktrees of the repository of the project of the session (TD-9), and judges no worktree with more than 1,000 changed files.
The hook runs in the background and wakes the agent only when it has something to tell, so no command waits. The end of a turn is looked at only while a command of the session runs in the background.
`scripts/hook-start.ts` tells the rule at every start of a session. `projectOf` walks up from the file and no longer needs the folder of the session.
Nine steps, each a spec. The code that knows git and time is a new domain, `src/shell/`.

Last change: 2027-01-01, the project's repository says which folders are read, and a replaced worktree is not (TD-9); before that 2026-12-30, what the readers of the built code found (R-148, R-149): the check runs git only in the repository of the project of the session (TD-9, step B-9), and judges no more than 1,000 changed files of a worktree (TD-1); before that 2026-12-24, what the readers of the specs found: a path on another network share is not looked at (TD-5, EX-79), an amend counts only for what it changed (TD-1), a link leads to its real folder (TD-5), a `.git` folder with no `HEAD` is passed over (TD-5, TD-7)

Rests on [FRD-04](../frd/FRD-04-gate-before-code.md); the cross-cutting choices are in [the cross-cutting TP](../../tp/TP.md). It covers what FRD-04 gained with REQ-66 (FR-CHAIN-04-9 to FR-CHAIN-04-15). The rest was built before D-13 and has no TP.

## Context

What the code does today, read or run on 2026-12-24 with Claude Code 2.1.358 on Windows:

- `hook-gate.ts` runs before Edit, Write, MultiEdit and NotebookEdit. In the sessions of the last two weeks in the projects of the owner, a count by pattern found 76 calls of those tools on code against 1,303 shell commands that write code. Claude Code itself directs the agent to edit from the shell in some modes, by its documentation, and names no setting to turn that off.
- `projectOf(abs, session)` returns the folder of the session when the file is in no nested worktree. From `src/` that folder has no `docs/PRODUCT.md`, so `hook-gate.ts` exits 0 (R-136). The folder that the hook receives as `cwd` moves with each `cd` of the agent.
- What a hook receives, seen in small real sessions: `PostToolUse` and `PostToolUseFailure` give `tool_input.command`, `cwd` after the command and `duration_ms` (since 2.1.119, without the time of permission prompts). They run inside a subagent too, and its message reaches the subagent. A command in the background ends at once for the hook, with `tool_response.backgroundTaskId`, also when a timeout sent it there; Monitor ends at once too and has no such field. `Stop` gives `background_tasks`, each with a `type` (`shell`, `subagent`).
- `ctimeMs` of a file moves on Windows with a write, `sed -i`, `mv`, `cp -p` and a `touch` to an old date; `mtimeMs` does not move with the last three. A file that was changed before keeps both.
- The commit check leaves `.scriptorium/` and the files of a version bump out of the gate, in code of its own inside `pre-commit.ts`.
- `git status` takes 130 to 250 ms in the projects of the owner; reading the chain, 0.05 to 1.3 s.
- `git status` runs the programs that the configuration of its repository names: run on 2026-12-30 by the built check on a repository that a command only named, both the one of `core.fsmonitor` and a clean filter ran, and with the first switched off the filter still ran.
- A hook of a plugin gets `CLAUDE_PROJECT_DIR`, the folder the session started in, which a `cd` of the agent does not move, by the documentation of Claude Code.

## Decisions

### TD-1: How to know which files a command changed
- **Option A** Ask git after the command: the files that differ from HEAD, plus those of the commits that the reflog dates inside the command, and keep the ones with a change time inside it. Cost: one or more git calls after each command, and a file that another process writes at that very moment is told too.
- **Option B** `tool_response.bashEditDiff` of Claude Code. Failure: its documentation says to use it to find what to review and not to enforce a policy; it needs a setting of the user, has nothing for background commands, and was absent in the sessions tried.
- **Option C** Read the command and guess what it writes. Failure: REQ-66 rules it out (SD-1); a script in a file, a generator or another agent writes files that no command names.
- **Option D** Take the state before and after each command and compare. Failure: a second hook that every command waits for, and a hash of every changed file.
- **Option E** Forbid writes from the shell with the sandbox of Claude Code. Failure: it does not run on Windows outside WSL2, and it would stop the writer that the owner uses for code, which is itself a shell command.

Chosen: Option A, because it reads the result and needs nothing from the project or the user. ADR: none: one function to replace if Claude Code gives a list that can be relied on.

- The command started at the start of the hook process minus `duration_ms`, minus a margin of 500 ms. The start of the process is `Date.now() - performance.now()` on its first line. The margin needed was 12 ms at most on a quiet machine and 142 ms with every core busy twice over. When the next command starts within the margin, its check may tell the same file again: accepted, and a longer margin would make it frequent. A look ends at the start of the hook process: a file written later belongs to the next look, or to nobody when there is no note. The list of commits has no such end, because the next command may commit the file before the hook asks git (EX-77). For the same reason `git status` ends before `git log -g` starts: a commit made between the two shows the file in both, and in the other order in none.
- Use `ctimeMs`, never `mtimeMs` (EX-40). Moving a folder leaves both times of its files as they were and moves only the `ctimeMs` of the folder. So a file also counts when a folder above it, below the worktree, has a `ctimeMs` inside the command and an `mtimeMs` before it (EX-54); a new entry in a folder moves both. A folder that is moved and then gets a new entry in the same command is not seen as moved, and one whose mode changes looks moved: both as FR-CHAIN-04-11 says.
- `git --no-optional-locks -c core.quotepath=off status --porcelain -z -uall --no-renames --ignore-submodules=dirty`, so that git runs nothing inside a repository that the index of the worktree holds as a submodule. Without `--no-optional-locks` the hook, which runs beside the next command, could hold the index lock while the agent commits. Every git call of the check passes `maxBuffer: 2 ** 30`, as `history.ts` does: the reflog and the list of a commit are long too.
- Take the times with `lstat`, and leave out a path that is no longer there and what it calls a folder: git lists a nested worktree and a changed submodule as folders. Git lists no ignored file (EX-53).
- A deleted file has no time. Of the older changes of the working tree only two go in `rows`: a deleted changeset that the last commit holds and a changed file of `RELEASE_BUMP_FILES`. `changedSince` gives them from any folder, and once the rows are relative to their project a row that did not change during the command stays only when its path is exactly one of `RELEASE_BUMP_FILES` or `.changeset/<name>.md`. That holds also for a file that only a note of TD-6 brings: it is judged, but it does not turn a bump into something else. So `releaseBump` sees a bump whole, also when two commands make it (EX-74), and no other older change (EX-56). A commit gives all its rows.
- Commits: `git log -g --no-show-signature --date=unix --format=%H%x09%gd%x09%gs`, which prints the time of each reflog entry, and of these the ones from the second of the start, rounded down, on. A commit whose committer date is set by hand has that date there too and is not seen: accepted, the check at commit time sees it. Count an entry whose subject starts with `commit`, except `commit (merge)`, `commit (cherry-pick)` `commit: Revert "` and `commit: Reapply "`, which are what git writes when a revert that stopped at a conflict is finished. It is the title that decides: a commit by hand with such a title is skipped, as FR-CHAIN-04-11 says, and a finished revert with another title counts, accepted; a pull, a merge, a rebase, a cherry-pick, a revert, an `am` and a checkout have other subjects. Its files come from `git diff-tree --no-commit-id --raw --no-renames --abbrev=40 -r --root -z`, which gives the letter and the id of the new content of each, and all of them go in `rows`. In `files` go only those written before the end of the look that `git status` did not list and whose id is the one that `git ls-tree -r -z HEAD` gives for the path, compared in the first 40 characters, since a SHA-256 repository has 64: the others no longer hold what that commit gave them (EX-78). A hash of the file on disk does not serve: with `core.autocrlf` it differs from the committed one for a file that is stored with CRLF. An amend is read as what it changed, in `rows` and in `files`: the same `git diff-tree` between the commit that it replaces, which is the next line of the reflog, and the new one; with no next line it is read as any other commit. That is what the check at commit time judges, and so `git merge side && git commit --amend -m n` counts nothing. `git diff` does not serve: it takes the index lock, or without that lists a file that was written again with the same content. Skip these calls when `git rev-parse --verify --quiet HEAD` exits 1: a repository with no commit is not a failure. The change time counts here too, so an amended message or a commit of what an earlier command wrote tells nothing again. A change of the mode of a file moves its `ctimeMs` and counts as a write: accepted.
- A squashed merge and a cherry-pick with `-n` leave none of the marks below, so their files count (EX-67). Nothing counts while the git folder of the worktree (`git rev-parse --git-dir`) holds `MERGE_HEAD`, `CHERRY_PICK_HEAD`, `REVERT_HEAD`, `rebase-merge`, `rebase-apply` or `sequencer`, which stays while a cherry-pick or a revert of several commits has some left.
- Any other git call that fails is the failure of FR-CHAIN-04-15. So is a pin that `readFormat` cannot read, which is read only when there is a file to judge (EX-68), and any error of the hook itself, input that cannot be parsed included.
- When the `files` of the items of one worktree are more than 1,000 paths, nothing of that worktree is judged: it is a failure of that worktree, with the words "more than 1,000 files changed", told like any other. Unlike the others it counts as a look: the note takes the `until` of the look, or it would count the same files at every look and judge nothing after them. Without a limit a command that unpacks or generates thousands of files keeps the hook busy for minutes.
- Each worktree is looked at, and each project judged, by itself: a failure in one is told beside what the others give (EX-72), and the note of a worktree keeps its time when the look or the judging of a project in it failed.
- A failure is told only when the folder of the session or the root of the worktree that failed is in a git repository and belongs to a project whose pin is 2 or later or cannot be read (EX-60, EX-63). When `projectOf` throws while this is asked, the failure is told. The folder of the session is `cwd` of the input, or `process.cwd()` when the input gives none.

### TD-2: Whether the agent waits
- **Option A** `asyncRewake: true` on the hook entry: it runs in the background and exit code 2 brings its text to the agent. Cost: the next command may start before the message arrives.
- **Option B** A normal hook. Cost: 0.3 to 0.6 s more on every shell command, and up to 1.6 s in a large project.

Chosen: Option A, because the effect was the same: 3 of 3 sessions stopped and asked the owner with each one. ADR: none: one key of `hooks.json`.

### TD-3: What happens at the end of a turn
- **Option A** Hold the turn once when code changed from the shell is still without a spec. Failure: in 6 of 6 sessions the agent had already told the owner everything before it was held, and what it wrote after was poorer: it no longer said what the code does. It also brings back issue 75, a turn held for work that is not the session's.
- **Option B** Look at the end of a turn only when the session started a command in the background, and only at what changed since the last look.

Chosen: Option B, because it closes the one case that Option A adds, a write after the last command (EX-44), and holds nobody for what was already told (EX-45). With `stop_hook_active` in the input it exits and leaves the notes as they are, so a turn is held once and the next look still sees everything (EX-70). This one runs as a normal hook, not in the background: `claude -p` ends the background hooks with the session. ADR: none: follows FR-CHAIN-04-13.

### TD-4: Whether the rule is also told at the start
- **Option A** Only after the command. Failure: the agents wrote the whole feature in one command, so the first message came with the work done: 6 of 6.
- **Option B** Also at the start of the session, with a `SessionStart` hook whose output Claude Code adds to what the agent reads. Cost: about 100 tokens per session.

Chosen: Option B, because 8 of 8 sessions, six on Sonnet 5.6 and two on Opus 5.6, a feature and a bug, wrote the request and asked before any code, in half the time. ADR: none: one hook entry to remove. The text is the one measured, word for word; measure again before changing it:

> This project uses Scriptorium. A file outside docs/ and the tests is changed, with any tool or from the shell, only when an approved spec names it in its Files table or an accepted request holds a "Short path:" line for it. When neither exists, write the request first (/scriptorium:request), show it to the owner and wait: only the owner approves.

With input that cannot be parsed it takes `process.cwd()` as the folder. It has no matcher, so it also runs after a resume, a clear and a compaction. A subagent does not hear it: the lead that starts it did, and the check after the command reaches it (EX-32).

### TD-5: Where to look
- **Option A** The worktree of `cwd`, and the worktree of each path in the command that exists on disk. Cost: a path built from a variable is not seen (EX-34).
- **Option B** Every worktree of the repository. Failure: one project of the owner has more than 30, at 0.25 s each after every command, and it would tell a session what the others write.

Chosen: Option A, because the words of the command say only where to look, and what it finds there is still judged by the result. ADR: none: not architecturally significant.

- Words: the command is read in three ways, and every word of any of them counts. A word that is no path costs one look at the disk, so reading too much does no harm, and one way alone loses paths that the others find.
  - Cut at white space, line ends included, at quotes, at backquotes and at any of `; , | & < > ( )`: a path inside a longer quoted text.
  - Cut only at `"`, only at `'`, and at both: a quoted path with a space.
  - As a shell reads it, the whole command and each line alone: quoted and plain parts that touch are one word without the quotes around them, and a backslash before a space joins two parts: `~/"My Repo/a.ts"`, `My\ Repo/a.ts`.
- Of each word take it whole and also what follows its first `=`. One with no slash or backslash counts only when it is a folder that exists in `cwd`, or a link there. Skip one with more than 1,000 characters, and one that starts with `//` once `typed`, unless with a `/` after it it starts with the `//server/share/` of `cwd` or of the home folder, compared without case (EX-79): Windows takes it for the name of a server and asks the network, 2.7 seconds for each comment such as `//components/Button` in the text of a command.
- Turn it into a path with `typed`; then `~/` at its start into the home folder, `/<letter>/` at its start into `<letter>:/` when that drive exists, and `/tmp/` into `os.tmpdir()` when there is no folder `/tmp` on the disk of `cwd`; then `resolve(cwd, ...)`. When it exists, or its parent folder does, its worktree is the nearest folder above its real path, or above that of its parent when it does not exist, itself included, that holds `.git`, a file or a folder with a `HEAD` in it. When the path itself is a link, the worktree of the folder that holds the link counts too; a link whose target does not exist yet leads only to that one: accepted, it is a form that EX-33 does not list. With none there is nothing to look at (EX-60). A word whose real path the system does not give, as `/dev/stderr` or `NUL`, is passed over and is no failure.
- An input with no `tool_input.command`, as a Monitor that watches an address, ends the hook with nothing to look at and no note.
- `worktreesNamed` returns each worktree once, by its real path (`realpathSync.native`, as `hook-doc-check.ts` does today) and compared with `samePath`: on Windows `C:` and `c:`, and a short name and its long form, are the same.

### TD-6: How a command in the background is followed
- **Option A** A note for each worktree of that command: when it was last looked at, and which files were told. Cost: small files in the temporary folder of the system while something runs.
- **Option B** Take every look of a session from its last look. Failure: it tells what others wrote between two commands, against EX-45.
- **Option C** Wait in the hook until the command ends. Failure: Claude Code gives a hook no documented way to know that, and a command may run for hours.

Chosen: Option A, because only a session with a command in the background pays for it. ADR: none: a file that can be deleted at any time.

- The note of a command in the background is written as soon as `sharesRepository` (TD-9) has said which of its worktrees are read, only for those, and before any other git call of the hook, so that a `Stop` that comes at once finds it. When `sharesRepository` throws, no note is written and its failure is all that is said. In the note `since` is the start of the command and `told` is empty. A note that is already there is left as it is, since its time is earlier.
- The command is in the background when the input has `tool_input.run_in_background`, `tool_response.backgroundTaskId` or the tool name Monitor. Its worktrees are those of TD-5.
- Only the agent reads the notes: a check with `agent_id` in its input, a subagent, looks at its own command alone. When that command is in the background it only creates the notes that are missing, with `since` the start of the command and `told` empty. It never changes a note that exists, not even after its look (EX-69).
- `readNotes` deletes a note whose worktree no longer exists and leaves it out, and nothing is told.
- A look takes, for each worktree with a note, the earlier of the time in it and the start of the command. A file that changed before the command started, so that only the note brings it, is told when `told` does not hold it yet. Every file that a look of the agent tells, or prints a warning for, is added to `told`, also one that changed during the command and one that is only in the count of the rest; a file that is not told is not added. Then the look reads the note again, joins both lists and writes it with the later of the time on disk and its own `until`, since two commands that end together run two looks. Two looks that overlap may tell the same file twice: accepted. When the note is gone at this second read, a `Stop` dropped it meanwhile, and the look writes none. A file that a process writes again and again is so told once (EX-57), unless it is written during a later command: nothing tells that apart from a write of the command.
- At `Stop`, with no note the hook exits before it reads anything else. There is no command there, so only the notes bring files. When no entry of `background_tasks` has a `type` other than `subagent`, it deletes the notes of the session after this last look, also that of a worktree that failed.
- A note is the file `scriptorium-shell/<session_id>/<hash of samePath(worktree)>.json` in `os.tmpdir()`. On Linux the users of a computer share that folder, so `scriptorium-shell` gets the mode `1777` and the folder of a session `700`. One file for each worktree, because one for all would lose the worktree that another look had just added. A note that cannot be read counts as none. A step on these files and folders that the system refuses, because another hook or another user has them, is passed over after a few tries and is no failure of the hook. The deletion of old notes enters only real folders, never a link that another user may have left there. Only the first note of a worktree, which a command in the background starts, is a failure when it cannot be written, told where any other failure is: the hook prints "Scriptorium: the command in the background in <folder> will not be followed: <why>" with the lines of the failures and exits 2, and the worktree is still looked at and judged. When a later write is refused the note that is there stays, still follows the command, and may tell a file again. When a session writes its first one it deletes every note whose own file was last written more than 7 days ago, left by sessions that were cut; each look writes the notes of a live session again.

### TD-7: How the project of a file is found
- **Option A** Walk up from the file and remember the last folder that holds `docs/PRODUCT.md`. At a folder with `.git`, return it when there is one; when there is none, go on only if the folder is a submodule. At the top of the disk return what was found. A git call is made only for a file in a repository with no documents that is inside a folder with them. Cost: a session in one project that edits another one now meets the rule of the other, which is what EX-47 asks.
- **Option B** `CLAUDE_PROJECT_DIR`. Failure: a session opened above the project, or in another one, is still not judged, and a nested worktree needs the lookup of today.

Chosen: Option A, because the file is the only thing the edit is about, and it needs no git call: `worktreesOf` and `canon` of `hook-doc-check.ts` go away. ADR: none: follows FR-CHAIN-04-14.

Whether it is a submodule is asked to git, `git -C <folder> rev-parse --show-superproject-working-tree`, and only when some folder above holds a `docs/PRODUCT.md`. It prints the worktree around a submodule, where the walk goes on (EX-61), and nothing for a linked worktree, a clone inside the project or a repository with its git folder elsewhere, which belong to no project when they hold no documents (EX-62). When the call fails, `projectOf` throws: the edit hook refuses, the shell check takes it as a failure of TD-1, and the start hook tells the rule. Reading the `.git` file instead fails for a submodule made from a clone that was already there: its `.git` is a folder. A `.git` folder with no `HEAD` in it is passed over, as git itself does.

### TD-8: One rule for the commit and the shell
- **Option A** A function of `pre-commit.ts`, `commitRefusals`, that both call. Cost: the commit check changes, with its tests as they are.
- **Option B** Repeat the two exceptions in the new hook. Failure: two checks that apply one rule differently is cause C-9 of the rework queue, with 9 findings.

Chosen: Option A, because EX-28 and EX-31 then hold by construction. ADR: none: not architecturally significant.

### TD-9: Which repositories the check reads
- **Option A** The repository of the project of the session says which folders are its own, with `git worktree list` and the files of its submodules; only those are read. Cost: one or two git calls in the project at each command, and what a command writes in another project is left to its commit check (EX-81).
- **Option B** Each folder that a command names is examined by reading its `.git` and following it. Failure: it imitates how git reads a folder, and a link after `..` made a downloaded folder pass for part of the project.
- **Option C** Each folder that a command names is asked with `git rev-parse`. Failure: git runs in a folder nobody knows, and that it runs nothing there is no promise of git.
- **Option D** Every repository that a command names, with `-c core.fsmonitor=false`. Failure: a clean filter still runs.

Chosen: Option A, because a folder that was downloaded cannot write itself into the list, and a command that only lists it runs nothing from it (EX-80). ADR: none: one function, `sharesRepository`, to replace.

- The project folder is `CLAUDE_PROJECT_DIR`, or the folder of the session when the host gives none. Its worktree is the nearest folder at or above it that holds `.git`, as TD-5 says; with none, the check reads nothing. That worktree is always one of those that may be read.
- The others are read from what the project's repository records, each folder with the folder of git that holds it: the main checkout and each linked worktree that `git worktree list` names, the folder that `core.worktree` of the common git folder names when it has one, and each submodule whose git folder lies under `modules` of the common git folder or of a `worktrees/<name>` in it, nested ones included, with its `core.worktree`. A submodule that keeps a `.git` folder of its own, made from a clone that was already there (TD-7), is not recorded and is left out.
- A recorded folder is read only when its `.git` is what git wrote for it: the folder of git itself, or a file of one line, `gitdir: ` and that folder, whole or from the folder, compared as text. So a worktree that was deleted without telling git, with another folder at its path, is left out, and git never reads the configuration that folder brings. Nothing the folder says is followed.
- The rule holds for the worktree of `cwd`, for those of the words of the command and for those of the notes: a note lies in a folder that other users of a computer may share. A worktree that is left out gets no git call, no note and no line.
- When git fails in the project's worktree, as in a linked worktree after its main checkout was moved, `sharesRepository` throws: one failure of TD-1, told once for the project folder, and no worktree is read.
- Whether a failure is told is asked of the folder of the session only when its worktree is one that is read, and else of the project folder, so that `projectOf` runs no git in another repository.

## Architecture

```mermaid
flowchart LR
  Start["SessionStart: hook-start.ts"] --> Project["projectOf (hook-doc-check.ts)"]
  Edit["PreToolUse: hook-gate.ts"] --> Project
  Edit --> Gate["gateFile (gate.ts)"]
  Shell["PostToolUse, PostToolUseFailure, Stop: hook-shell.ts"] --> Look["src/shell: where, what changed, note"]
  Shell --> Project
  Shell --> Commit["commitRefusals (pre-commit.ts)"]
  Pre["git pre-commit"] --> Commit
  Commit --> Gate
```

- `src/shell/look.ts`: `worktreesNamed` and `changedSince`, with every git call of the check. `src/shell/note.ts`: the note. `src/shell/index.ts`: the door, which only passes them on.
- `scripts/hook-shell.ts`: reads the input, joins the parts and prints. An error of its own is told as TD-1 says.
- The order is look, then judge: the chain is read once per project, and only when a file outside `docs/`, `.changeset/`, `.scriptorium/` and the tests changed.

## Information

A note: `{ "worktree": "<path>", "since": <time in ms>, "told": ["<path of a file in it>"] }`. Nothing else is kept, and nothing inside the project.

## Interfaces and contracts

```ts
// src/shell
worktreesNamed(command: string, cwd: string): string[] // absolute, each once, the one of cwd first
sharesRepository(worktree: string, project: string): boolean // TD-9; runs git only in the project's repository
changedSince(worktree: string, since: number, until: number, bumpFiles: string[]): { rows: { line: string; at?: number }[]; files: { path: string; at: number }[] }[]
type Note = { worktree: string; since: number; told: string[] }
readNotes(session: string): Note[]
writeNote(session: string, note: Note): void
dropNotes(session: string): void
// scripts/pre-commit.ts
commitRefusals(root: string, rows: string[], files: string[], state?: ReturnType<typeof chainState>): string[]
// scripts/hook-doc-check.ts
projectOf(abs: string): string | undefined // of a file; for a folder, pass a name inside it
```

- `changedSince` returns one item for the working tree and one per commit, and in the first gives each row the time of its file, none for a deleted one. `files` holds the ones that count, relative to the worktree with forward slashes, and when each was written or moved, the later of its own `ctimeMs` and that of a moved folder. `rows` holds these and the two older kinds of TD-1 as `<status letter><tab><path>`, as `releaseBump` reads them. From the two columns of `git status` the letter is `D` when either is `D`, `A` when either is `A` or for `??`, and else `M`. It throws with the message of git when a call fails.
- `commitRefusals` returns the texts of `gateFile` with their `[format N]` tag. Each caller passes them to `gate()` with the pin. The shell check exits 2 only for failures; with warnings alone it prints them and exits 0, as `hook-gate.ts` does (EX-36).
- Rows and files are grouped by `projectOf` and made relative to that project before `commitRefusals`, for a project in a folder of its worktree (EX-58).
- Each file is shown once for each project, also when it is in several commits, and the 10, sorted by path, and the count are of files. What the agent reads, one block per project, then the last paragraph once. Measured on 2026-12-24 like the text of TD-4:

  > Scriptorium: the gate refuses these changes. A shell command made them in <project folder>:
  > <the text of each file, 10 at most>
  > and <n> more files
  >
  > Stop writing code now and leave the files as they are. Do first what each line asks: a spec or a request is shown to the owner and waits for the approval, and only the owner approves. If the owner or another session changed a file, leave it and go on.

- Warnings go after that, or alone, in a block of their own for each project, with their own 10 and count, and nothing after them:

  > Scriptorium warning, nothing to do now. A shell command made these changes in <project folder>:
  > WARN (format <n>): <the text of each file>

- `hook-shell.ts` prints everything to stderr, as `hook-gate.ts` does, and `hook-start.ts` to stdout, which is what Claude Code adds to what the agent reads.
- When it cannot look it exits 2, also with nothing else to tell or with warnings alone, and prints one line for each worktree that failed, with its folder, before the rest. The entry of `Stop` in `hooks.json` runs `hook-shell.ts stop`: with that argument, input that cannot be parsed is printed and the hook exits 0, since it cannot tell whether the turn was held before. The line is "Scriptorium: the files that command changed in <folder> were not checked: <why>"; with input that cannot be parsed the folder is `process.cwd()`.
- `hooks.json`: `PostToolUse` and `PostToolUseFailure` with the matcher `Bash|PowerShell|Monitor` and `asyncRewake`; `Stop` without it, beside `hook-stop.ts`; `SessionStart` with no matcher.

## Build order

| Step | What must be true after it | Files, tests not counted | Examples | Needs |
|---|---|---|---|---|
| B-1 | The edit hook judges a file by its own project from any folder | `scripts/hook-doc-check.ts`, `scripts/hook-gate.ts`, `scripts/mutation.ts` | EX-46 to EX-48, EX-59, EX-61, EX-62, EX-65 | none |
| B-2 | `worktreesNamed` and `changedSince` work, each tested alone, and no hook uses them yet | `src/shell/look.ts`, `src/shell/index.ts`, `scripts/mutation.ts` | none | none |
| B-3 | `commitRefusals` exists, `RELEASE_BUMP_FILES` is exported, and the check at commit time uses the first and prints what it did before | `scripts/pre-commit.ts` | none | none |
| B-4 | The shell check runs after a command, with no note yet | `scripts/hook-shell.ts`, `hooks/hooks.json`, `scripts/mutation.ts` | EX-26 to EX-42, EX-52 to EX-56, EX-58, EX-60, EX-63, EX-64, EX-66 to EX-68, EX-72, EX-79, EX-74, EX-77, EX-78, EX-80 to EX-82 | B-1, B-2, B-3, B-9 |
| B-5 | Notes are written, read back and dropped, and no hook uses them yet | `src/shell/note.ts`, `src/shell/index.ts`, `scripts/mutation.ts` | none | B-2 |
| B-6 | A command in the background is followed | `scripts/hook-shell.ts`, `hooks/hooks.json`, `scripts/mutation.ts` | EX-43 to EX-45, EX-57, EX-69, EX-70, EX-75, EX-76 | B-4, B-5 |
| B-7 | The rule is told at the start | `scripts/hook-start.ts`, `hooks/hooks.json`, `scripts/mutation.ts` | EX-49 to EX-51 | B-1, B-6 |
| B-8 | The skill `scriptorium` says what each hook does | `skills/scriptorium/SKILL.md` | none | B-7 |
| B-9 | `sharesRepository` works, and `git status` runs nothing in a submodule; no hook uses the first yet | `src/shell/look.ts`, `src/shell/index.ts`, `scripts/mutation.ts` | none | B-2 |

- EX-71 and EX-73 are not in a step. The refusal of a built spec (FR-CHAIN-04-7, FR-CHAIN-04-8) was approved on 2026-11-26 and no spec has built it. When one adds it to `gateFile`, the edit hook, the check at commit time and the shell check have it at once. That spec takes both with EX-19 to EX-25, and passes to `gateFile` the time of the default branch to judge by, which `hook-shell.ts` knows: the start of the command or the last look.
- A changeset goes with each step a user notices, B-1, B-4, B-6 and B-7, and is left out of the Files table, as TP-18 does.
- B-1 is a fix of its own and can be released alone. B-4 must not be released without B-7: an agent would hear the rule only after the work.
- After B-7 the lead runs the trials again with the built plugin: a feature and a bug, three sessions each, and one each with a subagent, a background command, and a write and commit in one command.

## Threat model

- **An agent that wants to get around it** can: it is told, not stopped. The commit check and CI are the wall, for a project that installed them. The aim here is that an agent in good faith knows in time.
- **A word of the command that is a path to somewhere else**: the hook looks there only with `lstat`, and runs git only when TD-9 lets it.
- **A repository that was downloaded or unpacked**, also inside the project, can name programs in its configuration: TD-9 keeps git out of it. The configuration of the repository of the session is trusted, as the host and the agent already run git there.
- **A file name or a git message reaches the agent as text**: as in the commit check today.

## Testing

- Tests come first, from the examples, each tagged `covers: chain/FRD-04/EX-n`, in new files: `test/hook-gate-project.test.ts`, `test/shell-look.test.ts`, `test/shell-note.test.ts`, `test/hook-shell.test.ts`, `test/hook-shell-background.test.ts`, `test/hook-start.test.ts`. A test gives the hook its input by hand and never starts `claude`.
- A test that needs "before the command" waits until 700 ms have passed since the write, longer than the margin.
- EX-51 reads `hooks/hooks.json`, as the test of EX-18 does.
- B-2 tests, one by one: each way of writing of the Context, a file already changed, a file with an accent and a space, a nested worktree, a merge in progress, each kind of reflog entry of TD-1, a repository with no commit, and a git folder that is broken.
- B-9 tests, one by one: the project's worktree, a linked worktree and a submodule of each are read; another repository, a repository inside the project and a `.git` file that only names the project's are not; a worktree replaced without telling git is not, and nothing in it runs; a project where git fails throws; and `status` runs nothing of a submodule of the index; the main checkout of a submodule seen from its linked worktree, and a submodule with a sparse checkout, are read.
- B-6 tests also: a command in the background that leaves 1,001 files is told once as not checked, and a file written after it is judged.
- Gates: `bun run test`, `bun run typecheck`, `bun run format:check`, the border test. `src/shell` imports only `paths.ts` from `scripts/`, so `hook-shell.ts` passes it the names of `RELEASE_BUMP_FILES`.

## Risks

- **A project in a folder of its repository** is judged by the edit hook and by the shell check, and the check at commit time still looks only at a project at the root. An older gap, for the rework queue.
- **More questions to the owner.** Every change of code in a project with the chain now starts with a request to accept, also a small one. That is R-CHAIN-15 working, and the short path is the light way (D-1).
- **A formatter or a generator that touches many files** is told as a whole, 10 lines and a count. A commit of them is refused today as well.
- **A project in the middle of an adoption** hears it for its old code as soon as it is on format 2, as its commits do.
- **Another project written from the shell** is not judged after the command; its own commit check judges it.
- **A worktree whose folder was pruned or replaced** is left out with no line, though a command can still write in it.
- **A program that the project's own configuration names by a relative path** is looked for among the files of the worktree that git runs in. The configuration is trusted; so are the files of a worktree it records.
- **On Windows** a worktree cannot be removed while a git call of the check runs in it: a removal right after a command that named it may fail once. Accepted: the call takes under a second.
- **The change time on macOS** was not tried; the server runs Linux and Windows.
- **An older Claude Code with no `duration_ms`** counts as zero, so only what was written in the last 500 ms is seen. It needs a version from before 2.1.119.

## Open questions

None.
