# FRD-04: The gate before code edits

Status: Approved (2026-12-24)
Approval: content _E_Aqa9D0fRX; rests on ../PRD.md jpxC7kHvFpu_

## Summary

An agent cannot edit code or configuration unless an approved spec names the file in its Files table, or an accepted request declares it as a short path, and every row that spec quotes from an FRD already has a test. Tests and documents are outside the gate.
The agent hears this rule when its session starts. Code written from the shell, which no edit hook sees, is judged right after the command that wrote it, by the same rule as an edit, and the agent is told; nothing is undone, and a turn is held only for what changed while a command of the session runs in the background, once.
The project is that of the file, not of the folder the session is in. All of it is a format 2 rule: a format 1 project only sees a warning. A built spec authorizes no edit; that refusal is a format 6 rule.

Last change: 2026-12-24, code written from the shell, the rule told at the start, and the project taken from the file (REQ-66, R-130, R-136; FR-CHAIN-04-9 to FR-CHAIN-04-15, RULE-6 to RULE-9, EX-26 to EX-78, QC-1, QC-2, QC-5, QC-6); before that 2026-11-26, a built spec authorizes no edit and a started spec does (D-39, D-40, D-41)

One feature of the [slice PRD](../PRD.md). No technology names. Every row has an id; tests, specs and review findings cite the ids.

## Why
R-CHAIN-15, with L-12, D-29 Q-4 and D-30 in [the decision inbox](../../DECISIONS.md). On 2026-11-20 the lead and two builders each edited code outside an approved spec, and the builders kept working through a written pause: a rule in prose did not hold.

REQ-66 found that the rule was then met only by the edit tools, while agents write most code from the shell. In trials on 2026-12-24, 13 of 13 sessions that were told right after the command stopped, wrote the request and asked the owner, but the code was already written. With one line at the start of the session as well, 8 of 8 asked before they touched any code. So there are both: the line avoids the work, and the check after the command catches what the line did not.

## Requirements covered
R-CHAIN-15, R-CHAIN-28.

## Behavior

| ID | Pattern | Requirement |
|---|---|---|
| FR-CHAIN-04-1 | IF | IF an agent is about to edit a file outside the documents and the tests, and no approved spec names it in its Files table and no accepted request declares it as a short path, THEN the edit hook shall refuse the edit and say how to get one. |
| FR-CHAIN-04-2 | IF | IF the only spec that names the file is not approved THEN the edit hook shall refuse the edit and name the spec. |
| FR-CHAIN-04-3 | IF | IF the approved spec that names the file quotes FRD rows that no test covers yet THEN the edit hook shall refuse the edit and name those rows. |
| FR-CHAIN-04-4 | WHEN | WHEN a commit stages a file outside the documents and the tests, the pre-commit check shall fail it unless an approved spec or an accepted request's short path names it. |
| FR-CHAIN-04-5 | always | Configuration files shall be gated like code; test files, documents and the changesets folder shall not. |
| FR-CHAIN-04-6 | IF | IF the project's pin is format 1 THEN the gate shall only warn. |
| FR-CHAIN-04-7 | IF | IF an edit touches a file that only a built spec names, meaning every row it quotes carries a covers tag in a test already committed on the default branch, THEN the gate shall refuse it and say to write a new spec or a fix; a spec whose tags are only in uncommitted tests or only on a branch other than the default branch is started, and the gate shall allow its files once every row it quotes has a test (FR-CHAIN-04-3). |
| FR-CHAIN-04-8 | WHERE | WHERE a project is pinned to a format before 6, the gate shall print the refusal of FR-CHAIN-04-7 as a warning and allow the edit. |
| FR-CHAIN-04-9 | WHEN | WHEN a session of the agent starts, resumes, is cleared or is compacted in a project of format 2 or later, or in one whose pin cannot be read, the start hook shall tell the agent that a file outside the documents and the tests is changed, with any tool or from the shell, only under an approved spec or an accepted short path; and that when there is neither it writes the request first, shows it to the owner and waits, since only the owner approves. |
| FR-CHAIN-04-10 | WHEN | WHEN a shell command of the agent or of a subagent ends, whether it worked or failed, the shell check shall tell whoever ran it of each file that changed while it ran and that the edit hook would refuse (FR-CHAIN-04-1 to FR-CHAIN-04-3, FR-CHAIN-04-6 to FR-CHAIN-04-8) by the documents of its project. It says the text of each refusal and the project folder, with the first 10 files of each project in the order of their paths and the count of the rest; and it says to stop writing code, to leave the files as they are, that only the owner approves, and to go on when the owner or another session changed the file. It leaves out what the check at commit time leaves out. It judges by itself the files of each commit that FR-CHAIN-04-11 counts, with what that commit deletes, and as one more commit the uncommitted files that changed while the command ran, with the changesets deleted and the files of a version bump changed since the last commit, so that a bump made by two commands is still one; these are the ones in the folder of the project. Whether a spec is built it judges by the default branch as it was when the command started. What only warns (FR-CHAIN-04-6, FR-CHAIN-04-8) it prints with no request to stop, and that never holds a turn. It shall undo nothing, and the agent shall not wait for it. |
| FR-CHAIN-04-11 | always | The shell check shall count a file as changed while a command ran when it still exists after it, git does not ignore it, it was written after the command started, or it or a folder it is in was moved after that, and it either differs from the last commit, as every file does when there is none, or is in a commit made in that worktree between the start of the command and the moment the check looks, and still holds what that commit gave it. A commit that comes from another place does not count, whether by a merge, a rebase, a cherry-pick, a revert, a patch, a pull or a reset, and nothing counts in a worktree where a merge, a rebase, a cherry-pick, a revert or a patch is not finished. Any other change that a git command leaves uncommitted counts, as from a stash or a squashed merge, and so does a change of the permissions of a file or of its folder. Three cases are not seen and are left to the check at commit time: the files of a folder that is moved and gets a new file in the same command, a commit whose date is set by hand, and a commit by hand with the title that a revert has. |
| FR-CHAIN-04-12 | always | The shell check shall look in the git worktree of the folder the session is in when the command ends, and in the worktree of each path that the command names, when the file or folder of that path exists or the folder that would hold it does, also when it belongs to another project. A path counts whole, from the home folder or from the folder the session is in, in the forms of EX-33. When it cannot look in one of them it still looks in the others. It does not look into a submodule of these unless the session is in it or the command names a path in it. |
| FR-CHAIN-04-13 | WHILE | WHILE a command that the session started runs in the background, the shell check shall look again at the worktrees of that command after each later command of the agent, not of a subagent, and each time the agent ends its turn, at what changed since it last looked there, and shall tell each file that it finds this way once. A file written while a later command runs is told after that command each time, as in FR-CHAIN-04-10, since nothing shows which of the two wrote it. What it finds at the end of a turn it shall tell the agent before the turn ends, except what only warns, which it prints. When the agent ends a turn again after it was held, by this check or by another, the shell check does not look: what changed meanwhile is told at the next look. The first look at the end of a turn with no command running is the last one. A worktree that no longer exists is not looked at again, and nothing is told of it. For a file that only this second look brings, after a command or at the end of a turn, whether a spec is built is judged by the default branch as it was at the look before. |
| FR-CHAIN-04-14 | always | The project of a file shall be the outermost folder above it, inside the git worktree that holds it, with a docs/PRODUCT.md, whatever folder the session is in. A submodule that holds none belongs to the worktree around it. A file in no repository belongs to the outermost folder above it with a docs/PRODUCT.md. The documents that no gate looks at are those of the project: the docs/ of a folder inside it is judged like any other file, as at commit time. The edit hook, the shell check and the start hook shall use this one rule. |
| FR-CHAIN-04-15 | IF | IF the shell check cannot look, for an input it cannot read, a git command that fails or any other error, and the folder of the session or the worktree belongs to a project of format 2 or later, or to one whose pin cannot be read, THEN it shall tell the agent that the files of that command were not checked, and why. A pin that cannot be read is such an error only when a file to judge changed. An input that cannot be read at the end of a turn is printed and holds nothing. It says nothing where a project is in no git repository, nor where only a folder inside the worktree is a project and the session is outside it. |

## Rules and examples

| Rule | Text | Covers |
|---|---|---|
| RULE-1 | A file outside documents and tests is edited only under an approved spec that names it, or an accepted request's short path. | FR-CHAIN-04-1, FR-CHAIN-04-2, FR-CHAIN-04-4, FR-CHAIN-04-5 |
| RULE-2 | The tests come first: no code edit while a quoted FRD row has no test. | FR-CHAIN-04-3 |
| RULE-3 | The gate is a format 2 rule. | FR-CHAIN-04-6 |
| RULE-4 | A built spec, with every quoted row tagged in a test committed on the default branch, authorizes no edit; a started spec does, once every row it quotes has a test (FR-CHAIN-04-3), so the tests-first build can edit; a new spec or a fix carries any change to built code. | FR-CHAIN-04-7 |
| RULE-5 | The refusal of a built spec is a format 6 rule. | FR-CHAIN-04-8 |
| RULE-6 | Code changed from the shell meets the same refusals as an edit of it, and whoever ran the command is told right after it. | FR-CHAIN-04-10, FR-CHAIN-04-12, FR-CHAIN-04-13, FR-CHAIN-04-15 |
| RULE-7 | Only what changed while a command of the session ran is told, or, for a command in the background, between two looks at its worktrees: not what was already changed and the command did not write, nor what another session writes at another time, nor what git ignores, nor what a merge, a rebase, a cherry-pick or a revert commits, nor what a switch of branch brings. | FR-CHAIN-04-11, FR-CHAIN-04-13 |
| RULE-8 | The project is that of the file, not that of the folder the session is in. | FR-CHAIN-04-10, FR-CHAIN-04-14 |
| RULE-9 | In a session that starts inside a project the agent hears the rule before its first command. | FR-CHAIN-04-9 |

| Example | Rule | Kind | Given | When | Then |
|---|---|---|---|---|---|
| EX-1 | RULE-2 | positive | An approved spec lists scripts/a.ts in Files and every row it quotes has a test | the agent edits scripts/a.ts | the edit goes ahead |
| EX-2 | RULE-1 | negative | No spec lists scripts/b.ts | the agent edits scripts/b.ts | it is refused with "scripts/b.ts: no approved spec names it in its Files table" and the way to write one |
| EX-3 | RULE-1 | negative | Only a draft spec lists scripts/a.ts | the agent edits scripts/a.ts | it is refused and names that spec as not approved |
| EX-4 | RULE-1 | positive | The agent edits test/a.test.ts or docs/x.md | the edit hook runs | the edit goes ahead with no spec |
| EX-5 | RULE-1 | positive | An accepted request holds the line "Short path: scripts/c.ts" | the agent edits scripts/c.ts | the edit goes ahead |
| EX-6 | RULE-1 | negative | An open request holds the line "Short path: scripts/c.ts" | the agent edits scripts/c.ts | it is refused |
| EX-7 | RULE-1 | negative | No spec lists package.json | the agent edits package.json | it is refused: configuration is gated like code |
| EX-8 | RULE-1 | positive | An approved spec lists "src/pickups/" in Files | the agent edits src/pickups/book.ts | the edit goes ahead: a row ending in a slash names the folder |
| EX-9 | RULE-1 | negative | A commit stages scripts/b.ts and no approved spec lists it | pre-commit runs | it fails and names scripts/b.ts |
| EX-10 | RULE-2 | negative | An approved spec lists scripts/a.ts and quotes FRD-01 EX-4, and no test carries a covers tag for EX-4 | the agent edits scripts/a.ts | it is refused with "write the tests first: FRD-01/EX-4" |
| EX-11 | RULE-2 | boundary | An approved spec quotes rows from a request, not an FRD | the agent edits a file it lists | the edit goes ahead: only FRD rows have covers tags |
| EX-12 | RULE-3 | positive | A format 1 project and no spec lists scripts/b.ts | the agent edits scripts/b.ts | the edit goes ahead and prints "WARN (format 2):" with the refusal text |
| EX-13 | RULE-3 | boundary | A project has no docs/PRODUCT.md | the agent edits any file | the hook does nothing |
| EX-14 | RULE-1 | negative | An approved spec lists scripts/a.ts but changed after its approval | the agent edits scripts/a.ts | it is refused: a drifted spec does not count as approved |
| EX-15 | RULE-2 | negative | An approved spec quotes FRD-01 EX-4 and the only test tag is for FRD-02 EX-4 | the agent edits a file it lists | it is refused with "write the tests first: FRD-01/EX-4" |
| EX-16 | RULE-1 | negative | The host sends the edit hook input it cannot parse | the edit hook runs | it exits 2 and says why: an error never allows an edit |
| EX-17 | RULE-1 | negative | No spec lists notes/a.ipynb | the agent edits notes/a.ipynb with NotebookEdit | it is refused |
| EX-18 | RULE-1 | positive | The plugin is installed | its hook configuration is read | a PreToolUse entry runs the edit hook for Edit, Write, MultiEdit and NotebookEdit |
| EX-19 | RULE-4 | negative | The only spec that names scripts/check.ts is built: every row it quotes is tagged in a test committed on the default branch | the agent edits scripts/check.ts | it is refused with "scripts/check.ts: only a built spec names it" and says to write a new spec or a fix |
| EX-23 | RULE-4 | positive | The only spec that names scripts/check.ts quotes EX-1 and EX-2, and their tags are only in a test file that is not committed | the agent edits scripts/check.ts | the edit goes ahead: the spec is started, not built |
| EX-24 | RULE-4 | positive | The only spec that names scripts/check.ts quotes EX-1 and EX-2, and their tags are committed only on a branch other than the default branch, and that branch is checked out | the agent edits scripts/check.ts | the edit goes ahead: the spec is started, not built |
| EX-25 | RULE-2 | negative | The only spec that names scripts/check.ts quotes EX-1 and EX-2, and only EX-1 is tagged, in a test committed on the default branch | the agent edits scripts/check.ts | it is refused with "write the tests first: EX-2" by FR-CHAIN-04-3, and the spec is started, not built |
| EX-20 | RULE-4 | positive | A built spec and an approved spec that is not built both name scripts/check.ts | the agent edits scripts/check.ts | the edit goes ahead |
| EX-21 | RULE-5 | boundary | The project is pinned to format 5 and the only spec that names scripts/check.ts is built | the agent edits scripts/check.ts | the edit goes ahead and prints "WARN (format 6):" with the refusal text |
| EX-22 | RULE-5 | positive | The project is pinned to format 5 and an approved spec that is not built names scripts/check.ts | the agent edits scripts/check.ts | the edit goes ahead with no warning |
| EX-26 | RULE-6 | negative | No spec lists src/a.ts | a shell command of the agent writes src/a.ts and ends | the agent is told "src/a.ts: no approved spec names it in its Files table", the project folder, to stop writing code, to leave the files as they are, that only the owner approves, and to go on when the owner or another session changed the file; src/a.ts stays as the command left it |
| EX-27 | RULE-6 | positive | An approved spec lists src/a.ts in Files and every row it quotes has a test | a shell command writes src/a.ts and ends | nothing is told |
| EX-28 | RULE-6 | positive | No spec lists any file | a shell command writes docs/x.md, test/a.test.ts, .changeset/x.md and .scriptorium/config.json and ends | nothing is told: a commit of them is not refused either |
| EX-29 | RULE-6 | negative | No spec lists src/a.ts | a shell command writes src/a.ts and then ends with exit code 3 | the agent is told "src/a.ts: no approved spec names it in its Files table" |
| EX-30 | RULE-6 | negative | No spec lists src/a.ts and the project has no check at commit time | one shell command writes src/a.ts and commits it | the agent is told "src/a.ts: no approved spec names it in its Files table" |
| EX-31 | RULE-6 | boundary | A changeset waits and no spec lists package.json | a shell command makes the version bump: it changes package.json, CHANGELOG.md and .claude-plugin/plugin.json and deletes the changeset | nothing is told: a commit of a version bump is not refused either |
| EX-32 | RULE-6 | negative | No spec lists src/a.ts | a shell command of a subagent writes src/a.ts and ends | the subagent is told "src/a.ts: no approved spec names it in its Files table" |
| EX-33 | RULE-6 | negative | The session is in the main checkout, and an approved spec lists src/a.ts there but not in the worktree .claude/worktrees/w | a shell command that names .claude/worktrees/w by its path, whole, from the session folder or from the home folder with ~, with either slash, in quotes or with a backslash before each space, and on Windows also as /c/repo/.claude/worktrees/w or under /tmp/, writes src/a.ts in it and ends | the agent is told "src/a.ts: no approved spec names it in its Files table", with the folder of the worktree |
| EX-34 | RULE-6 | boundary | The session is in the main checkout and no spec lists src/a.ts | a shell command writes src/a.ts in a worktree whose path it builds from a variable, so that no path of it stands in the command | nothing is told; the check at commit time refuses it (EX-9) |
| EX-35 | RULE-6 | boundary | No spec lists any of the 12 files src/f01.ts to src/f12.ts | one shell command writes the 12 files and ends | the agent is told the first 10 and then "and 2 more files" |
| EX-36 | RULE-6 | boundary | A format 1 project and no spec lists src/a.ts | a shell command writes src/a.ts and ends | the shell check prints "WARN (format 2):" with the refusal text, as the edit hook does in EX-12, and does not ask the agent to stop |
| EX-37 | RULE-6 | boundary | A project has no docs/PRODUCT.md | a shell command writes src/a.ts and ends | nothing is told |
| EX-38 | RULE-6 | negative | No spec lists src/a.ts, and git fails in the worktree | a shell command writes src/a.ts and ends | the agent is told that the files of that command were not checked, with the message of git |
| EX-39 | RULE-7 | positive | src/b.ts, which no spec lists, was already changed a minute before the command started | a shell command that takes 1 second writes docs/x.md and ends | nothing is told |
| EX-40 | RULE-7 | negative | No spec lists src/a.ts, and a file outside the project was last written a month ago | a shell command moves that file to src/a.ts and ends | the agent is told "src/a.ts: no approved spec names it in its Files table": when it was moved counts, not when it was written |
| EX-41 | RULE-7 | positive | Another branch has a commit that changes src/a.ts, which no spec lists | a shell command switches to that branch, merges it, rebases on it, pulls it, resets to it, or brings the commit with a cherry-pick, and ends | nothing is told |
| EX-42 | RULE-7 | boundary | A merge stopped at a conflict and left src/a.ts, which no spec lists, changed | a shell command writes src/a.ts and ends | nothing is told while the merge is not finished |
| EX-43 | RULE-7 | negative | No spec lists src/a.ts, and the agent started a command in the background that writes src/a.ts a minute later | the agent runs another command, which names no path, after src/a.ts was written | the agent is told "src/a.ts: no approved spec names it in its Files table" when that other command ends |
| EX-44 | RULE-7 | negative | No spec lists src/a.ts, and a command in the background wrote it after the last command of the agent | the agent ends its turn | the agent is told "src/a.ts: no approved spec names it in its Files table" before the turn ends; when it ends the turn again, nothing is told and the turn ends |
| EX-45 | RULE-7 | positive | The session started no command in the background, and another session writes src/b.ts, which no spec lists, in the same folder between two commands | the agent ends its turn | nothing is told and the turn ends |
| EX-46 | RULE-8 | negative | No spec lists src/b.ts and the session is in the folder src/ | the agent edits src/b.ts with an edit tool | it is refused as from the root of the project |
| EX-47 | RULE-8 | negative | The session is in another project, and no spec of this one lists src/b.ts | the agent edits src/b.ts of this project with an edit tool | it is refused with the documents of this project |
| EX-48 | RULE-8 | boundary | The folder examples/larder of a project holds a docs/PRODUCT.md of its own and is not a repository of its own | the agent edits examples/larder/src/x.ts or examples/larder/docs/PRD.md, from the root or from examples/larder | it is judged by the documents of the outer project, under that path, and refused when no spec of the outer project names it |
| EX-49 | RULE-9 | positive | A project of format 2 or later, or one whose .scriptorium/config.json cannot be read | a session starts, resumes, is cleared or is compacted in it or in a folder inside it | what the agent reads says what FR-CHAIN-04-9 lists, with the names of the request skill and of the Short path line |
| EX-50 | RULE-9 | boundary | A format 1 project, or a folder with no project | a session starts in it | the start hook says nothing |
| EX-51 | RULE-6 | positive | The plugin is installed | its hook configuration is read | the shell check runs when a command of Bash, PowerShell or Monitor ends, worked or failed, and the agent does not wait for it; it also runs at the end of a turn, and there the agent waits; the start hook runs at every start of a session |
| EX-52 | RULE-6 | negative | An approved spec lists src/a.ts and quotes FRD-01 EX-4, which no test covers | a shell command writes src/a.ts and ends | the agent is told "write the tests first: FRD-01/EX-4" |
| EX-53 | RULE-7 | positive | Git ignores the folder dist/ | a shell command writes dist/x.js and ends | nothing is told |
| EX-54 | RULE-7 | negative | No spec lists src/drafts/a.ts, and the folder drafts/ holds a.ts, last written a month ago | a shell command moves the folder drafts/ to src/drafts/ and ends | the agent is told "src/drafts/a.ts: no approved spec names it in its Files table" |
| EX-55 | RULE-7 | negative | No spec lists src/a.ts, and a stash holds a change of it | a shell command brings back the stash and ends | the agent is told "src/a.ts: no approved spec names it in its Files table" |
| EX-56 | RULE-6 | boundary | docs/requests/REQ-9-x.md, not yet committed, was written an hour ago, src/old.ts was deleted an hour ago, a changeset waits and no spec lists package.json | a shell command makes the version bump of EX-31 | nothing is told: the older changes are not judged with the bump |
| EX-57 | RULE-7 | boundary | No spec lists src/gen.ts, and a command in the background writes it again after each command of the agent has ended | the agent runs two more commands and then ends its turn | the agent is told "src/gen.ts: no approved spec names it in its Files table" after the first of them, and not after the second nor at the end of the turn |
| EX-58 | RULE-8 | boundary | The root of the repository has no docs/PRODUCT.md, the folder app/ has one, and no spec of app/ lists src/a.ts | a shell command writes app/src/a.ts and ends | the agent is told "src/a.ts: no approved spec names it in its Files table", with the folder app/ |
| EX-59 | RULE-8 | boundary | A format 2 project in no git repository, and no spec lists src/b.ts | the agent edits src/b.ts with an edit tool | it is refused as in a repository |
| EX-60 | RULE-6 | boundary | A format 2 project in no git repository, and no spec lists src/b.ts | a shell command writes src/b.ts and ends | nothing is told |
| EX-61 | RULE-8 | boundary | A project has the submodule vendor/lib, which holds no docs/PRODUCT.md, and no spec lists vendor/lib/a.ts | the agent edits vendor/lib/a.ts with an edit tool | it is refused by the documents of the project, as vendor/lib/a.ts |
| EX-62 | RULE-8 | boundary | The worktree .claude/worktrees/old, inside a project, is on a branch with no docs/PRODUCT.md | the agent edits src/a.ts of that worktree with an edit tool | the hook does nothing: the file belongs to no project |
| EX-63 | RULE-6 | boundary | The session is in a repository with no docs/PRODUCT.md, and git fails in it | a shell command ends | nothing is told |
| EX-64 | RULE-6 | negative | The session is in a format 2 project | the host sends the shell check input that it cannot parse | the agent is told that the files of that command were not checked, and why |
| EX-65 | RULE-8 | positive | An approved spec lists src/a.ts in Files, every row it quotes has a test, and the session is in the folder src/ | the agent edits src/a.ts with an edit tool | the edit goes ahead |
| EX-66 | RULE-6 | boundary | A changeset waits and no spec lists package.json | one shell command makes the version bump of EX-31 and commits it | nothing is told |
| EX-67 | RULE-7 | negative | Another branch has a commit that changes src/a.ts, which no spec lists | a shell command merges that branch squashed, which leaves the change uncommitted, and ends | the agent is told "src/a.ts: no approved spec names it in its Files table" |
| EX-68 | RULE-6 | negative | The .scriptorium/config.json of the project holds a text that cannot be read | a shell command that writes only docs/x.md ends, and then another that writes src/a.ts | nothing is told after the first; after the second the agent is told that its files were not checked, and that the configuration cannot be read |
| EX-69 | RULE-7 | negative | No spec lists src/gen.ts, and a command that the agent started in the background wrote it | a command of a subagent that names no path ends, and then the agent ends its turn | the subagent is told nothing and the agent is told "src/gen.ts: no approved spec names it in its Files table" |
| EX-70 | RULE-7 | boundary | The turn was held for src/a.ts, and then the command in the background wrote src/c.ts, which no spec lists, and ended | the agent ends the turn again, and later ends its next turn | the first of these turns ends, and in the next one the agent is told "src/c.ts: no approved spec names it in its Files table" |
| EX-71 | RULE-6 | negative | A format 6 project, and the only spec that names src/a.ts is built | a shell command writes src/a.ts and ends | the agent is told "src/a.ts: only a built spec names it", as the edit hook says in EX-19 |
| EX-72 | RULE-6 | boundary | No spec lists src/a.ts, and git fails in another worktree of the same project | a shell command that names a path of that worktree writes src/a.ts and ends | the agent is told "src/a.ts: no approved spec names it in its Files table", and also that the files of the other worktree were not checked |
| EX-73 | RULE-6 | positive | A format 6 project on its default branch, and a started, approved spec that names src/a.ts and has one quoted row with no committed test | one shell command writes src/a.ts and the test of that row and commits both | nothing is told: the spec was not built when the command started |
| EX-74 | RULE-6 | boundary | A command changed package.json and CHANGELOG.md and deleted the changeset, nothing is committed, and no spec lists .claude-plugin/plugin.json | a second shell command changes .claude-plugin/plugin.json to the new version | nothing is told: both commands are one version bump |
| EX-75 | RULE-7 | boundary | A command of the session runs in the background, and another session writes src/b.ts, which no spec lists, in the same folder between two commands | the agent ends its turn, and then ends it again | the agent is told "src/b.ts: no approved spec names it in its Files table" the first time, with the words to go on when another session changed the file, and the second time the turn ends |
| EX-76 | RULE-7 | boundary | A command in the background names the worktree .claude/worktrees/w, and a later command removed that worktree | the agent runs another command and ends its turn | nothing is told and the turn ends |
| EX-77 | RULE-6 | negative | No spec lists src/a.ts | a shell command writes src/a.ts and ends, and the next command commits it before the check of the first one has looked | the check of the first command tells the agent "src/a.ts: no approved spec names it in its Files table" |
| EX-78 | RULE-7 | boundary | src/a.ts, which no spec lists, was already changed, and the default branch holds another version of it | one shell command commits it on its branch and switches to the default branch | nothing is told |

### Coverage waivers
None.

## Decision table
What the edit hook does with a file, and what the shell check tells of one that changed. The first row that matches wins.

| ID | Inside documents or tests | Named by an approved spec or an accepted short path | Its quoted FRD rows all tested | Result |
|---|---|---|---|---|
| DT-1 | yes | any | any | Allowed |
| DT-2 | no | no | any | Refused: no approved spec |
| DT-3 | no | yes | no | Refused: tests first |
| DT-4 | no | yes | yes | Allowed |

The shell check, like the check at commit time, does not judge .scriptorium/ nor the files of a version bump (EX-28, EX-31).

## States
n/a: the gate reads the documents and tests every time. What the shell check keeps while a command runs in the background is a note of where and since when to look and of what was told, not a state that a document or the owner sees.

## Invariants
n/a: the repository keeps no invariants register yet; RULE-1 to RULE-9 are covered by the examples.

## Quality criteria

| ID | Characteristic (ISO/IEC 25010) | Criterion |
|---|---|---|
| QC-1 | Functional suitability | All 78 examples pass, and the scan reports 0 uncovered ids of this FRD. |
| QC-2 | Performance efficiency | The edit hook answers in under 500 ms on this repository, measured in one test. The agent never waits for the shell check after a command, asserted in EX-51. |
| QC-3 | Compatibility | The examples pass on both CI systems, with paths given with either slash. |
| QC-4 | Interaction capability | Every refusal names the file, the reason and the skill that unblocks it, asserted in EX-2, EX-3 and EX-10. |
| QC-5 | Reliability | A hook error, such as unreadable input, refuses the edit and says why, never allows it silently. The shell check says when it could not look, asserted in EX-38, EX-64 and EX-68. |
| QC-6 | Security | The shell check sees a file after it was written, not before. Pre-commit runs the same rule on staged files, asserted in EX-9, for what it does not see: a worktree that the command does not name by its path (EX-34) or names in a form that EX-33 does not list, also when the command starts in it and ends in another, what a process writes after its command ended when the command left it running and the host does not know it, the last command of a session that the host ends before the check has looked, and a file written by a tool that is neither an edit tool nor a shell. Neither sees a file of a submodule that the command does not name, and pre-commit sees only a project at the root of its repository. CI does not run the gate. |
| QC-7 | Maintainability | The scan reports 0 dead tags and 0 uncovered ids for this FRD at approval. |
| QC-8 | Flexibility | n/a: the exemptions are fixed. |
| QC-9 | Safety | n/a: a wrong result delays an edit and endangers nobody. |

## Cross-cutting
n/a: the repository keeps no cross-cutting register yet.

## Information
Reads: the edited path the agent host gives, every spec's status and Files table, every request's status and Short path line, the covers tags in the tests, the pin; for the shell check, how long the command took, the files that differ from the last commit, when each was written and the commits made meanwhile. Keeps, only while a command of the session runs in the background, which worktrees it names, when they were last looked at and which files were told, outside the project. Exempt: docs/, .changeset/, test folders and test files (the same list as the changeset rule).

## Open questions
None.

## Acceptance criteria
Generated from the examples, decision table and states; never edited by hand.

- **AC-1** (EX-1): Given An approved spec lists scripts/a.ts in Files and every row it quotes has a test, when the agent edits scripts/a.ts, then the edit goes ahead.
- **AC-2** (EX-2): Given No spec lists scripts/b.ts, when the agent edits scripts/b.ts, then it is refused with "scripts/b.ts: no approved spec names it in its Files table" and the way to write one.
- **AC-3** (EX-3): Given Only a draft spec lists scripts/a.ts, when the agent edits scripts/a.ts, then it is refused and names that spec as not approved.
- **AC-4** (EX-4): Given The agent edits test/a.test.ts or docs/x.md, when the edit hook runs, then the edit goes ahead with no spec.
- **AC-5** (EX-5): Given An accepted request holds the line "Short path: scripts/c.ts", when the agent edits scripts/c.ts, then the edit goes ahead.
- **AC-6** (EX-6): Given An open request holds the line "Short path: scripts/c.ts", when the agent edits scripts/c.ts, then it is refused.
- **AC-7** (EX-7): Given No spec lists package.json, when the agent edits package.json, then it is refused: configuration is gated like code.
- **AC-8** (EX-8): Given An approved spec lists "src/pickups/" in Files, when the agent edits src/pickups/book.ts, then the edit goes ahead: a row ending in a slash names the folder.
- **AC-9** (EX-9): Given A commit stages scripts/b.ts and no approved spec lists it, when pre-commit runs, then it fails and names scripts/b.ts.
- **AC-10** (EX-10): Given An approved spec lists scripts/a.ts and quotes FRD-01 EX-4, and no test carries a covers tag for EX-4, when the agent edits scripts/a.ts, then it is refused with "write the tests first: FRD-01/EX-4".
- **AC-11** (EX-11): Given An approved spec quotes rows from a request, not an FRD, when the agent edits a file it lists, then the edit goes ahead: only FRD rows have covers tags.
- **AC-12** (EX-12): Given A format 1 project and no spec lists scripts/b.ts, when the agent edits scripts/b.ts, then the edit goes ahead and prints "WARN (format 2):" with the refusal text.
- **AC-13** (EX-13): Given A project has no docs/PRODUCT.md, when the agent edits any file, then the hook does nothing.
- **AC-14** (EX-14): Given An approved spec lists scripts/a.ts but changed after its approval, when the agent edits scripts/a.ts, then it is refused: a drifted spec does not count as approved.
- **AC-15** (EX-15): Given An approved spec quotes FRD-01 EX-4 and the only test tag is for FRD-02 EX-4, when the agent edits a file it lists, then it is refused with "write the tests first: FRD-01/EX-4".
- **AC-16** (EX-16): Given The host sends the edit hook input it cannot parse, when the edit hook runs, then it exits 2 and says why: an error never allows an edit.
- **AC-17** (EX-17): Given No spec lists notes/a.ipynb, when the agent edits notes/a.ipynb with NotebookEdit, then it is refused.
- **AC-18** (EX-18): Given The plugin is installed, when its hook configuration is read, then a PreToolUse entry runs the edit hook for Edit, Write, MultiEdit and NotebookEdit.
- **AC-19** (DT-1): Given a file inside documents or tests: yes, named by an approved spec or short path: any, its quoted FRD rows all tested: any, when the edit hook runs, then the result is: allowed.
- **AC-20** (DT-2): Given a file inside documents or tests: no, named by an approved spec or short path: no, its quoted FRD rows all tested: any, when the edit hook runs, then the result is: refused: no approved spec.
- **AC-21** (DT-3): Given a file inside documents or tests: no, named by an approved spec or short path: yes, its quoted FRD rows all tested: no, when the edit hook runs, then the result is: refused: tests first.
- **AC-22** (DT-4): Given a file inside documents or tests: no, named by an approved spec or short path: yes, its quoted FRD rows all tested: yes, when the edit hook runs, then the result is: allowed.
- **AC-23** (EX-19): Given The only spec that names scripts/check.ts is built: every row it quotes is tagged in a test committed on the default branch, when the agent edits scripts/check.ts, then it is refused with "scripts/check.ts: only a built spec names it" and says to write a new spec or a fix.
- **AC-24** (EX-20): Given A built spec and an approved spec that is not built both name scripts/check.ts, when the agent edits scripts/check.ts, then the edit goes ahead.
- **AC-25** (EX-21): Given The project is pinned to format 5 and the only spec that names scripts/check.ts is built, when the agent edits scripts/check.ts, then the edit goes ahead and prints "WARN (format 6):" with the refusal text.
- **AC-26** (EX-22): Given The project is pinned to format 5 and an approved spec that is not built names scripts/check.ts, when the agent edits scripts/check.ts, then the edit goes ahead with no warning.
- **AC-27** (EX-23): Given The only spec that names scripts/check.ts quotes EX-1 and EX-2, and their tags are only in a test file that is not committed, when the agent edits scripts/check.ts, then the edit goes ahead: the spec is started, not built.
- **AC-28** (EX-24): Given The only spec that names scripts/check.ts quotes EX-1 and EX-2, and their tags are committed only on a branch other than the default branch, and that branch is checked out, when the agent edits scripts/check.ts, then the edit goes ahead: the spec is started, not built.
- **AC-29** (EX-25): Given The only spec that names scripts/check.ts quotes EX-1 and EX-2, and only EX-1 is tagged, in a test committed on the default branch, when the agent edits scripts/check.ts, then it is refused with "write the tests first: EX-2" by FR-CHAIN-04-3, and the spec is started, not built.
- **AC-30** (EX-26): Given No spec lists src/a.ts, when a shell command of the agent writes src/a.ts and ends, then the agent is told "src/a.ts: no approved spec names it in its Files table", the project folder, to stop writing code, to leave the files as they are, that only the owner approves, and to go on when the owner or another session changed the file; src/a.ts stays as the command left it.
- **AC-31** (EX-27): Given An approved spec lists src/a.ts in Files and every row it quotes has a test, when a shell command writes src/a.ts and ends, then nothing is told.
- **AC-32** (EX-28): Given No spec lists any file, when a shell command writes docs/x.md, test/a.test.ts, .changeset/x.md and .scriptorium/config.json and ends, then nothing is told: a commit of them is not refused either.
- **AC-33** (EX-29): Given No spec lists src/a.ts, when a shell command writes src/a.ts and then ends with exit code 3, then the agent is told "src/a.ts: no approved spec names it in its Files table".
- **AC-34** (EX-30): Given No spec lists src/a.ts and the project has no check at commit time, when one shell command writes src/a.ts and commits it, then the agent is told "src/a.ts: no approved spec names it in its Files table".
- **AC-35** (EX-31): Given A changeset waits and no spec lists package.json, when a shell command makes the version bump: it changes package.json, CHANGELOG.md and .claude-plugin/plugin.json and deletes the changeset, then nothing is told: a commit of a version bump is not refused either.
- **AC-36** (EX-32): Given No spec lists src/a.ts, when a shell command of a subagent writes src/a.ts and ends, then the subagent is told "src/a.ts: no approved spec names it in its Files table".
- **AC-37** (EX-33): Given The session is in the main checkout, and an approved spec lists src/a.ts there but not in the worktree .claude/worktrees/w, when a shell command that names .claude/worktrees/w by its path, whole, from the session folder or from the home folder with ~, with either slash, in quotes or with a backslash before each space, and on Windows also as /c/repo/.claude/worktrees/w or under /tmp/, writes src/a.ts in it and ends, then the agent is told "src/a.ts: no approved spec names it in its Files table", with the folder of the worktree.
- **AC-38** (EX-34): Given The session is in the main checkout and no spec lists src/a.ts, when a shell command writes src/a.ts in a worktree whose path it builds from a variable, so that no path of it stands in the command, then nothing is told; the check at commit time refuses it (EX-9).
- **AC-39** (EX-35): Given No spec lists any of the 12 files src/f01.ts to src/f12.ts, when one shell command writes the 12 files and ends, then the agent is told the first 10 and then "and 2 more files".
- **AC-40** (EX-36): Given A format 1 project and no spec lists src/a.ts, when a shell command writes src/a.ts and ends, then the shell check prints "WARN (format 2):" with the refusal text, as the edit hook does in EX-12, and does not ask the agent to stop.
- **AC-41** (EX-37): Given A project has no docs/PRODUCT.md, when a shell command writes src/a.ts and ends, then nothing is told.
- **AC-42** (EX-38): Given No spec lists src/a.ts, and git fails in the worktree, when a shell command writes src/a.ts and ends, then the agent is told that the files of that command were not checked, with the message of git.
- **AC-43** (EX-39): Given src/b.ts, which no spec lists, was already changed a minute before the command started, when a shell command that takes 1 second writes docs/x.md and ends, then nothing is told.
- **AC-44** (EX-40): Given No spec lists src/a.ts, and a file outside the project was last written a month ago, when a shell command moves that file to src/a.ts and ends, then the agent is told "src/a.ts: no approved spec names it in its Files table": when it was moved counts, not when it was written.
- **AC-45** (EX-41): Given Another branch has a commit that changes src/a.ts, which no spec lists, when a shell command switches to that branch, merges it, rebases on it, pulls it, resets to it, or brings the commit with a cherry-pick, and ends, then nothing is told.
- **AC-46** (EX-42): Given A merge stopped at a conflict and left src/a.ts, which no spec lists, changed, when a shell command writes src/a.ts and ends, then nothing is told while the merge is not finished.
- **AC-47** (EX-43): Given No spec lists src/a.ts, and the agent started a command in the background that writes src/a.ts a minute later, when the agent runs another command, which names no path, after src/a.ts was written, then the agent is told "src/a.ts: no approved spec names it in its Files table" when that other command ends.
- **AC-48** (EX-44): Given No spec lists src/a.ts, and a command in the background wrote it after the last command of the agent, when the agent ends its turn, then the agent is told "src/a.ts: no approved spec names it in its Files table" before the turn ends; when it ends the turn again, nothing is told and the turn ends.
- **AC-49** (EX-45): Given The session started no command in the background, and another session writes src/b.ts, which no spec lists, in the same folder between two commands, when the agent ends its turn, then nothing is told and the turn ends.
- **AC-50** (EX-46): Given No spec lists src/b.ts and the session is in the folder src/, when the agent edits src/b.ts with an edit tool, then it is refused as from the root of the project.
- **AC-51** (EX-47): Given The session is in another project, and no spec of this one lists src/b.ts, when the agent edits src/b.ts of this project with an edit tool, then it is refused with the documents of this project.
- **AC-52** (EX-48): Given The folder examples/larder of a project holds a docs/PRODUCT.md of its own and is not a repository of its own, when the agent edits examples/larder/src/x.ts or examples/larder/docs/PRD.md, from the root or from examples/larder, then it is judged by the documents of the outer project, under that path, and refused when no spec of the outer project names it.
- **AC-53** (EX-49): Given A project of format 2 or later, or one whose .scriptorium/config.json cannot be read, when a session starts, resumes, is cleared or is compacted in it or in a folder inside it, then what the agent reads says what FR-CHAIN-04-9 lists, with the names of the request skill and of the Short path line.
- **AC-54** (EX-50): Given A format 1 project, or a folder with no project, when a session starts in it, then the start hook says nothing.
- **AC-55** (EX-51): Given The plugin is installed, when its hook configuration is read, then the shell check runs when a command of Bash, PowerShell or Monitor ends, worked or failed, and the agent does not wait for it; it also runs at the end of a turn, and there the agent waits; the start hook runs at every start of a session.
- **AC-56** (EX-52): Given An approved spec lists src/a.ts and quotes FRD-01 EX-4, which no test covers, when a shell command writes src/a.ts and ends, then the agent is told "write the tests first: FRD-01/EX-4".
- **AC-57** (EX-53): Given Git ignores the folder dist/, when a shell command writes dist/x.js and ends, then nothing is told.
- **AC-58** (EX-54): Given No spec lists src/drafts/a.ts, and the folder drafts/ holds a.ts, last written a month ago, when a shell command moves the folder drafts/ to src/drafts/ and ends, then the agent is told "src/drafts/a.ts: no approved spec names it in its Files table".
- **AC-59** (EX-55): Given No spec lists src/a.ts, and a stash holds a change of it, when a shell command brings back the stash and ends, then the agent is told "src/a.ts: no approved spec names it in its Files table".
- **AC-60** (EX-56): Given docs/requests/REQ-9-x.md, not yet committed, was written an hour ago, src/old.ts was deleted an hour ago, a changeset waits and no spec lists package.json, when a shell command makes the version bump of EX-31, then nothing is told: the older changes are not judged with the bump.
- **AC-61** (EX-57): Given No spec lists src/gen.ts, and a command in the background writes it again after each command of the agent has ended, when the agent runs two more commands and then ends its turn, then the agent is told "src/gen.ts: no approved spec names it in its Files table" after the first of them, and not after the second nor at the end of the turn.
- **AC-62** (EX-58): Given The root of the repository has no docs/PRODUCT.md, the folder app/ has one, and no spec of app/ lists src/a.ts, when a shell command writes app/src/a.ts and ends, then the agent is told "src/a.ts: no approved spec names it in its Files table", with the folder app/.
- **AC-63** (EX-59): Given A format 2 project in no git repository, and no spec lists src/b.ts, when the agent edits src/b.ts with an edit tool, then it is refused as in a repository.
- **AC-64** (EX-60): Given A format 2 project in no git repository, and no spec lists src/b.ts, when a shell command writes src/b.ts and ends, then nothing is told.
- **AC-65** (EX-61): Given A project has the submodule vendor/lib, which holds no docs/PRODUCT.md, and no spec lists vendor/lib/a.ts, when the agent edits vendor/lib/a.ts with an edit tool, then it is refused by the documents of the project, as vendor/lib/a.ts.
- **AC-66** (EX-62): Given The worktree .claude/worktrees/old, inside a project, is on a branch with no docs/PRODUCT.md, when the agent edits src/a.ts of that worktree with an edit tool, then the hook does nothing: the file belongs to no project.
- **AC-67** (EX-63): Given The session is in a repository with no docs/PRODUCT.md, and git fails in it, when a shell command ends, then nothing is told.
- **AC-68** (EX-64): Given The session is in a format 2 project, when the host sends the shell check input that it cannot parse, then the agent is told that the files of that command were not checked, and why.
- **AC-69** (EX-65): Given An approved spec lists src/a.ts in Files, every row it quotes has a test, and the session is in the folder src/, when the agent edits src/a.ts with an edit tool, then the edit goes ahead.
- **AC-70** (EX-66): Given A changeset waits and no spec lists package.json, when one shell command makes the version bump of EX-31 and commits it, then nothing is told.
- **AC-71** (EX-67): Given Another branch has a commit that changes src/a.ts, which no spec lists, when a shell command merges that branch squashed, which leaves the change uncommitted, and ends, then the agent is told "src/a.ts: no approved spec names it in its Files table".
- **AC-72** (EX-68): Given The .scriptorium/config.json of the project holds a text that cannot be read, when a shell command that writes only docs/x.md ends, and then another that writes src/a.ts, then nothing is told after the first; after the second the agent is told that its files were not checked, and that the configuration cannot be read.
- **AC-73** (EX-69): Given No spec lists src/gen.ts, and a command that the agent started in the background wrote it, when a command of a subagent that names no path ends, and then the agent ends its turn, then the subagent is told nothing and the agent is told "src/gen.ts: no approved spec names it in its Files table".
- **AC-74** (EX-70): Given The turn was held for src/a.ts, and then the command in the background wrote src/c.ts, which no spec lists, and ended, when the agent ends the turn again, and later ends its next turn, then the first of these turns ends, and in the next one the agent is told "src/c.ts: no approved spec names it in its Files table".
- **AC-75** (EX-71): Given A format 6 project, and the only spec that names src/a.ts is built, when a shell command writes src/a.ts and ends, then the agent is told "src/a.ts: only a built spec names it", as the edit hook says in EX-19.
- **AC-76** (EX-72): Given No spec lists src/a.ts, and git fails in another worktree of the same project, when a shell command that names a path of that worktree writes src/a.ts and ends, then the agent is told "src/a.ts: no approved spec names it in its Files table", and also that the files of the other worktree were not checked.
- **AC-77** (EX-73): Given A format 6 project on its default branch, and a started, approved spec that names src/a.ts and has one quoted row with no committed test, when one shell command writes src/a.ts and the test of that row and commits both, then nothing is told: the spec was not built when the command started.
- **AC-78** (EX-74): Given A command changed package.json and CHANGELOG.md and deleted the changeset, nothing is committed, and no spec lists .claude-plugin/plugin.json, when a second shell command changes .claude-plugin/plugin.json to the new version, then nothing is told: both commands are one version bump.
- **AC-79** (EX-75): Given A command of the session runs in the background, and another session writes src/b.ts, which no spec lists, in the same folder between two commands, when the agent ends its turn, and then ends it again, then the agent is told "src/b.ts: no approved spec names it in its Files table" the first time, with the words to go on when another session changed the file, and the second time the turn ends.
- **AC-80** (EX-76): Given A command in the background names the worktree .claude/worktrees/w, and a later command removed that worktree, when the agent runs another command and ends its turn, then nothing is told and the turn ends.
- **AC-81** (EX-77): Given No spec lists src/a.ts, when a shell command writes src/a.ts and ends, and the next command commits it before the check of the first one has looked, then the check of the first command tells the agent "src/a.ts: no approved spec names it in its Files table".
- **AC-82** (EX-78): Given src/a.ts, which no spec lists, was already changed, and the default branch holds another version of it, when one shell command commits it on its branch and switches to the default branch, then nothing is told.
