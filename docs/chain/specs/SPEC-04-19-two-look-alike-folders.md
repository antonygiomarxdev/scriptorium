# SPEC-04-19: A look-alike folder name does not hide a folder that a command names

Status: Approved (2027-01-02)
Approval: content XoP7OJaP2Tpj; rows ../frd/FRD-04-gate-before-code.md FR-CHAIN-04-1=G2aq8vOCNT-6,FR-CHAIN-04-3=YVVFluwIoSRo,FR-CHAIN-04-6=ZYVrONMG_HMQ,FR-CHAIN-04-7=wevBk2NT0SPH,FR-CHAIN-04-8=rj-zwG6aeh3X,FR-CHAIN-04-10=u2W-E8yo6LtI,FR-CHAIN-04-11=t_1CQ834GqeQ,FR-CHAIN-04-12=uwOXXj077EQP,FR-CHAIN-04-13=mV00XA1XnD7U,FR-CHAIN-04-15=FQxBWeSb_T3X,RULE-6=cib5HifmNxf7,EX-33=EfzVROz7LhQV,EX-79=kjHbjJRADrJi,EX-80=ESgAx_5X0tOV,EX-81=iJrw758IQemG,EX-82=Ijqqul_H-q2w
Rests on: ../frd/FRD-04-gate-before-code.md
Blocked by: SPEC-04-17

## Summary
`worktreesNamed` drops a folder as repeated only when its path is the same text as one it has, or the disk says it is the same folder. By lower case, a folder whose name has U+212A for a `k` hid the real one.

Last change: 2027-01-01, first draft, from a security review of SPEC-04-17

## Rows

| EX-33 | RULE-6 | negative | The session is in the main checkout, and an approved spec lists src/a.ts there but not in the worktree .claude/worktrees/w | a shell command that names .claude/worktrees/w by its path, whole, from the session folder or from the home folder with ~, with either slash, in quotes or with a backslash before each space, and on Windows also as /c/repo/.claude/worktrees/w or under /tmp/, writes src/a.ts in it and ends | the agent is told "src/a.ts: no approved spec names it in its Files table", with the folder of the worktree |

## Files
| Path | Create or change | Holds |
|---|---|---|
| `src/shell/look.ts` | Change | `worktreesNamed` drops a folder only by its exact text or by the disk (EX-33) |
| `scripts/mutation.ts` | Change | `"test/shell-lookalike.test.ts"` added to the list of `"src/shell/look.ts"` in the `MAP` |
| `test/shell-lookalike.test.ts` | Create | The case under Test cases (EX-33) |

## Reuses
- `src/shell/look.ts` `sameFolder`: two paths are the same folder when the disk says so (SPEC-04-17).
- Built by earlier specs: `folder`, `put` and `git` of test/gate-project.ts (SPEC-04-6).

## Tests first
EX-33, as the case below in `test/shell-lookalike.test.ts`, written before the code, under the comment `// covers: chain/FRD-04/EX-33`. Before the build it fails on Windows; on a disk with no look-alike it passes.

## Test cases
1. EX-33. "kit" is a folder of a `folder()` and K a folder beside it whose name is U+212A (the Kelvin sign) followed by "it", each a repository that holds "a.ts"; O is another `folder()`. `worktreesNamed("cat <K>/a.ts <kit>/a.ts", O)`, both paths with forward slashes, holds both K and "kit", compared as exact text and not with `samePath`. When the disk says that K is the same folder as "kit", the case ends before the call.

## Build
1. In `worktreesNamed` a folder is left out only when one already listed has exactly its text, or `sameFolder` says that both are the same folder. `samePath` is no longer used for it.
2. No branch on the operating system. Add `.changeset/shell-lookalike.md`, an empty changeset, the two lines `---` and `---`. Leave `bun test test/shell-look.test.ts test/shell-repo.test.ts --timeout 180000`, `bun run typecheck` and `bun run format:check` passing.

## Done when
`bun test test/shell-lookalike.test.ts --timeout 120000 && bun test test/mutation.test.ts test/borders.test.ts test/no-system-branches.test.ts --timeout 120000`

## Out of scope
The names under which SPEC-04-14 keeps its notes.

## Open questions
None.
