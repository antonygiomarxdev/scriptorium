# SPEC-18-2: The last approved version of a document and the files of a project

Status: Approved (2026-12-24)
Approval: content xmLWVEz7vLhQ; rests on ../tp/TP-18-reviewed-before-approval.md 9u3dxUzxUhXi
Rests on: ../tp/TP-18-reviewed-before-approval.md
Blocked by: none

## Summary

Four helpers that later specs of TP-18 call: `lastApproved` in `scripts/history.ts`, `projectFiles` in `scripts/testfiles.ts`, `today` and the exported `STATUS` in `scripts/drift.ts`. On the way, git is read right for a folder with an accent and for more than 1 MiB of output.

Last change: 2026-12-23, gaps of its first reading closed

## Rows

| B-2 | `lastApproved`, `projectFiles`, `today` and the exported `STATUS` exist, and no command prints anything new, except that `history` works in a folder with an accent and a git list or document over 1 MiB is read | `scripts/history.ts`, `scripts/testfiles.ts`, `scripts/drift.ts` | none | none |

## Files
| Path | Create or change | Holds |
|---|---|---|
| `scripts/history.ts` | Change | `lastApproved`, the field `copied` of `Commit`, and git called for any name and size (B-2) |
| `scripts/testfiles.ts` | Change | `projectFiles`, and one function that calls git, shared with `testFiles` (B-2) |
| `scripts/drift.ts` | Change | `STATUS` exported, `today`, and `approve` on its command line dated with it (B-2) |
| `test/last-approved.test.ts` | Create | The cases under Test cases (B-2) |

The changeset is not in the table, which is at its cap, and is still added: `.changeset/history-any-name-and-size.md`, a patch: `history` works for a document in a folder with an accent, and a document or a list of files over 1 MiB is read from git.

## Reuses
- `scripts/drift.ts` `headerLine`, `fingerprint`, `same`: the header Approval line, and whether a stored fingerprint fits a text.
- `scripts/history.ts` `commits`: the log of one document, renames followed.
- `scripts/testfiles.ts` `testFiles`: already calls `git ls-files -z`; the call moves into the shared function.
- `test/history.test.ts` `repo`: the shape of a temporary repository in a test.
- Precedent: SPEC-14-1-test-files-list.md, which built `testFiles`.

## Tests first
B-2, as the cases below in `test/last-approved.test.ts`, written before the code, each under the comment `// covers: chain/TP-18/B-2`. Import the three modules with `import * as`, so that a missing export fails its own case and not the whole file.

## Test cases
Run git in a new temporary folder with `-c user.name=t -c user.email=t@example.com -c commit.gpgsign=false -c protocol.file.allow=always` before the command. LINES is 30 lines, `Line 0 of the document.` to `Line 29 of the document.`. A draft is `# FRD-01: x`, a blank line, `Status: Draft`, a blank line, `## Summary`, a blank line and LINES. "Approved" is the same text with `Status: Approved (2026-12-20)` and, on the next line, `Approval: content <fingerprint of the draft>; rests on ../PRD.md AAAAAAAAAAAA`. The document is "docs/a/frd/FRD-01-x.md" unless a case says otherwise.

1. `lastApproved(doc)`, no repository. Approved, but with the status line `Status: Draft`: the text of the file. The same with `\r\n` line ends: the text of the file, unchanged. Approved with a line `More.` added at the end: `undefined`.
2. Commits: draft, Approved, Approved with `More.`; then a draft with one more line in the folder: the text Approved. Commit it, delete the file and commit, write another draft and commit: still the text Approved. Then `git mv` to "docs/a/frd/FRD-01-y.md" and commit: `lastApproved` of the new path is still the text Approved. Merge, in a new repository: commit a draft, change `Line 5 of the document.` to `Five.` in a branch and to `5.` in the main one, merge, write Approved over the conflict and commit it; add a line and commit: `lastApproved` is the text Approved, and `commits(doc)`, with no flag, does not list the merge.
3. Copy. Commit Approved. Write "docs/a/frd/FRD-02-z.md", the same text with `Line 3 of the document.` and `Line 4 of the document.` replaced by `Changed.`, and commit; add a line and commit. `commits` of the copy gives `copied` as `[false, true, false]`, and `lastApproved` gives `undefined`, not the text of the source.
4. Accent. Commit Approved as "docs/café/frd/FRD-01-x.md", then add `More.` in the folder. The `path` of its one commit is "docs/café/frd/FRD-01-x.md", `lastApproved` is the text Approved, `history(doc)[1]` starts with `approved at `, and `projectFiles` of the repository is that one path.
5. Large. The same as case 4 in the usual folder, with `0123456789abcde\n` 75,000 times added to LINES: `lastApproved` is the text Approved and `history(doc)[1]` starts with `approved at `. Compare the lengths first, so that a failure does not print the text.
6. `projectFiles(root)`. Repository with ".gitignore" (`out/` and `.env`) and "src/gone.ts" committed; then delete "src/gone.ts" and write "src/new.ts", ".env", "out/a.ts" and "app/x.ts", with `git init` in "app": `[".gitignore", "src/gone.ts", "src/new.ts"]`. With `src` of that folder as the root: `["gone.ts", "new.ts"]`.
7. No repository, with "a.ts", "node_modules/p/b.js" and "big.txt" of 1,100,000 characters, "link", made with `symlinkSync(<another folder that holds "s.txt">, <link>, "junction")`, and "app", a folder with `git init`, ".gitignore" (`.env`) and ".env": the three files and "app/.gitignore", sorted, and nothing else. Then write a file ".git" that holds `gitdir: nowhere`: it throws, and the message holds `fatal:`.
8. Submodule. Commit "lib.ts" in a second repository, add that one to the first with `git submodule add <path> mod`, commit, and write "mod/untracked.ts": the list holds "mod/lib.ts" and not "mod/untracked.ts".
9. List over 1 MiB. ".gitignore" holds `out/`; write "test/a.test.ts" and "out/test/b.test.ts"; `git add -A`; then give `git update-index --index-info` on stdin 9,000 lines `100644 e69de29bb2d1d6434b8b29ae775ad8c2e48c5391<tab>gen/<5-digit number><120 times x>.txt`. No such file is needed on disk. `projectFiles` has 9,002 entries, and `testFiles` has one, ending in "test/a.test.ts": today it also lists the ignored one, because it falls back to its walk.
10. `drift.ts`. With `setSystemTime(new Date("2026-12-24T12:00:00Z"))` of `bun:test`, `today()` is `2026-12-24`; reset the clock after. `STATUS` matches `Status: Draft` and `**Status:** Approved (2026-12-24)`, and not `Status: Superseded by x.md (2026-12-24)` or `## Status`.

## Build
```ts
// scripts/history.ts
export type Commit = { date: string; sha: string; subject: string; path: string; copied: boolean };
export function commits(doc: string, ...flags: string[]): Commit[];
export function lastApproved(doc: string): string | undefined;
// scripts/testfiles.ts
function gitFiles(root: string, ...flags: string[]): string[]; // git ls-files -z <flags>, split at "\0", empty names dropped
export function projectFiles(root: string): string[];
// scripts/drift.ts
export const today = (): string => new Date().toISOString().slice(0, 10);
```
1. `git` in `history.ts` and `gitFiles` pass `maxBuffer: 2 ** 30`; over the default of 1 MiB the call fails.
2. `commits` runs `git -c core.quotepath=off log --follow --name-status`, then `flags`, with the format it has. The file line is `M<tab>path`, or `R072<tab>old<tab>new`: split it at tabs, `path` is the last part, and `copied` is true when the first starts with `C`. A commit with no file line keeps the path `""`.
3. `lastApproved`: a version counts when its header Approval line, found with `headerLine(lines, "Approval")`, matches `/^Approval: content ([^;\s]+)/` and `same` accepts that token for the text, whatever its Status says. Return the text of the file if it counts, else of the newest commit of `commits(doc, "-c")` that does, read with `git show <sha>:<path>`. `commits` throws outside a repository, and `git show` fails for a commit that deleted the file: both mean "not this one", never an error. Without `-c` git gives no file line for a merge, so a version approved while a conflict was resolved is missed; its line is `MM<tab>path`. No other caller passes a flag. After the first commit with `copied`, itself still tried, stop with `undefined`; go on through renames, which are followed once committed.
4. `projectFiles`: when `root` or a folder above it has a `.git`, folder or file, join `gitFiles(root, "--cached", "--recurse-submodules")` and `gitFiles(root, "--others", "--exclude-standard")`; git refuses the two in one call. Drop each name that ends in `/`: it is another repository inside the project, such as a linked worktree, and its files are not the project's. Let a failure of git throw: a walk would list ignored files. With no `.git`, list every file below `root`, `node_modules` and large files too, so do not use `walk` of `trace.ts`; go into real folders only, and neither list nor follow a link. A folder below that has its own `.git` gives the list of `projectFiles` of that folder instead, since it can ignore files; never list what is in a `.git`. Return each path once, sorted, relative to `root`, with forward slashes. A deleted file that is still tracked stays in the list.
5. `testFiles` calls `gitFiles` with the flags it has today and keeps its own walk on any failure of git.
6. `approve` on the command line of `drift.ts` uses `today()`. If SPEC-01-1 was built first, `drift.ts` already has an exported helper for the local day: keep it and its name, and add `export const today = <that helper>` below it instead of the `today` shown above; no other file changes. Case 10 holds for both.

Beyond the row above, one output changes by itself: `drift.ts changes` finds the old text of a row in a folder with an accent, since it reads `commits` too. Nothing else prints anything new. Do not touch `approvalCommit`, `rowTextAt` or `scripts/check.ts`. Leave `bun run typecheck` and `bun run format:check` passing.

## Done when
`bun test test/last-approved.test.ts --timeout 120000 && bun test test/history.test.ts test/testfiles.test.ts test/drift.test.ts --timeout 120000`

## Out of scope
Comparing a document with its last approved version, and `check.ts approve` using `today` (step B-6). The copy of the files (SPEC-18-4). The `MAP` of `scripts/mutation.ts`: the spec of step B-6 adds `test/last-approved.test.ts` to the entries of `scripts/drift.ts`, `scripts/history.ts` and `scripts/testfiles.ts`.

## Open questions
None.
