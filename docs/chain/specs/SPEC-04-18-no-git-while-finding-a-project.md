# SPEC-04-18: Finding the project of a file runs no program of an unrecorded repository

Status: Approved (2027-01-02)
Approval: content -WVlMdVu2LDT; rows ../frd/FRD-04-gate-before-code.md FR-CHAIN-04-1=G2aq8vOCNT-6,FR-CHAIN-04-3=YVVFluwIoSRo,FR-CHAIN-04-6=ZYVrONMG_HMQ,FR-CHAIN-04-7=wevBk2NT0SPH,FR-CHAIN-04-8=rj-zwG6aeh3X,FR-CHAIN-04-10=u2W-E8yo6LtI,FR-CHAIN-04-11=t_1CQ834GqeQ,FR-CHAIN-04-12=uwOXXj077EQP,FR-CHAIN-04-13=mV00XA1XnD7U,FR-CHAIN-04-15=FQxBWeSb_T3X,RULE-6=cib5HifmNxf7,EX-33=EfzVROz7LhQV,EX-79=kjHbjJRADrJi,EX-80=ESgAx_5X0tOV,EX-81=iJrw758IQemG,EX-82=Ijqqul_H-q2w
Rests on: ../frd/FRD-04-gate-before-code.md
Blocked by: SPEC-04-12, SPEC-04-17

## Summary
`projectOf` asks git whether a folder is a submodule with `core.fsmonitor` off, and the shell check asks it only in folders of the project's repository.

Last change: 2027-01-01, first draft, from a security review of SPEC-04-12 and the first reading of this spec

## Rows

| EX-80 | RULE-6 | negative | The session is in a project, and a folder of it, evil/, is a repository of its own whose git configuration names a program to run | a shell command that names evil/ ends | the program is not run and nothing is told of the files of evil/ |

## Files
| Path | Create or change | Holds |
|---|---|---|
| `scripts/hook-doc-check.ts` | Change | `projectOf` takes `mayAsk`, and its git call turns `core.fsmonitor` off (EX-80) |
| `scripts/hook-shell.ts` | Change | Every call of `projectOf` passes `mayAsk` (EX-80) |
| `scripts/mutation.ts` | Change | `"test/shell-unrecorded.test.ts"` added to the lists of `"scripts/hook-doc-check.ts"` and `"scripts/hook-shell.ts"` in the `MAP` |
| `test/shell-unrecorded.test.ts` | Create | The cases under Test cases (EX-80) |
| `test/hook-shell-git.test.ts` | Change | The part of the EX-38 test with "bad/.git", as case 6 says (EX-80) |

## Reuses
- `scripts/hook-doc-check.ts` `projectOf`: the walk that finds the project, which gets one argument more.
- Built by earlier specs: `sharesRepository` (SPEC-04-17); `repo`, `folder`, `put`, `git`, `hook`, `shell` and `tells` of test/gate-project.ts (SPEC-04-6, SPEC-04-10, SPEC-04-12).

## Tests first
EX-80, as the cases below in `test/shell-unrecorded.test.ts`, written before the code, each under the comment `// covers: chain/FRD-04/EX-80`. Before the build cases 1 to 4 fail and case 5 passes.

## Test cases
P, `shell` and "nothing" are those of SPEC-04-10. MARK and PROG are those of SPEC-04-17. N is P that also tracks "vendor/lib/sub/a.ts" in a commit, and then has `git init` with one commit of everything in "vendor/lib", `git init` in "vendor/lib/sub", and last `core.fsmonitor` set in "vendor/lib" to PROG, with forward slashes inside double quotes.
1. EX-80. N; `f` writes a new text in "vendor/lib/sub/a.ts" and the command is `x`: nothing, and there is no MARK.
2. EX-80. P that also tracks "vendor/lib/a.ts", and then "vendor/lib" has a file ".git" that says `gitdir: ` and a folder that does not exist; `f` writes a new text in "vendor/lib/a.ts": nothing. git is not run there, so no failure is told.
3. EX-80. N; `hook("hook-gate.ts", { cwd: P, tool_input: { file_path: <P>/vendor/lib/sub/a.ts } })` ends with code 0, and there is no MARK.
4. EX-80. N, where P also tracks "vendor/lib/docs/PRODUCT.md" and "vendor/lib/src/a.ts", both there before the `git init` of "vendor/lib"; `f` writes a new text in "vendor/lib/src/a.ts": nothing, and there is no MARK.
5. EX-80, a submodule seen from inside. P has the submodule "vendor/lib", with no "docs/PRODUCT.md" (`git -c protocol.file.allow=always submodule add -q <another repository> vendor/lib`, committed); `cwd` and `project` are "vendor/lib" of P, `f` writes "vendor/lib/a.ts" and the command is `x`: tells `vendor/lib/a.ts`, with the folder of P.
6. EX-80, a broken `.git` inside the project. In the test "EX-38: a broken repository is told as not checked, and one bad folder does not hide the others" of `test/hook-shell-git.test.ts`, where "bad/.git" holds `nonsense` and `f` writes "bad/a.ts" and "src/a.ts": exit code 2 and stderr is the block of P that tells `src/a.ts`, with no line of a failure before it. This replaces what case 5 of SPEC-04-11 says about "bad/.git"; the rest of that test stays.

## Build
1. `projectOf(abs: string, mayAsk: (dir: string) => boolean = () => true): string | undefined`. At the first folder with a `.git` that it reaches, it asks `mayAsk(dir)` before anything else, also when it has already found a project below; at a further one it asks only when it would run git there, that is, when no project has been found yet, and else returns the project found. When the answer is `false` it returns `undefined`, and no git is run. Its git call becomes `git -c core.fsmonitor=false -C <dir> rev-parse --show-superproject-working-tree`.
2. In `scripts/hook-shell.ts` the two calls of `projectOf` that find the project of a changed file or of a row of a commit pass `(dir) => sharesRepository(dir, project)`, with the `project` of SPEC-04-12, and the answer for each `dir` is kept, so one run of the hook asks it once. What `sharesRepository` throws is handled as what `projectOf` throws is today. The call that asks whether a failure is told, made only for the project folder or a worktree that is read, and the other callers of `projectOf` stay as they are.
3. No branch on the operating system. Add `.changeset/shell-unrecorded.md`, an empty changeset, the two lines `---` and `---`. Leave `bun test test/hook-shell.test.ts test/hook-shell-git.test.ts test/hook-shell-where.test.ts test/hook-gate-project.test.ts test/hooks.test.ts test/shell-repo.test.ts --timeout 180000`, `bun run typecheck` and `bun run format:check` passing.

## Done when
`bun test test/shell-unrecorded.test.ts --timeout 180000 && bun test test/mutation.test.ts test/borders.test.ts test/no-system-branches.test.ts --timeout 120000`

## Out of scope
The edit hook still asks git in a folder that the project does not record, as TD-5 of TP-04 says, now without `core.fsmonitor`; what it runs in another chain project is not changed here. Two look-alike folder names in one command (SPEC-04-19). Commands in the background (SPEC-04-14).

## Open questions
None.
