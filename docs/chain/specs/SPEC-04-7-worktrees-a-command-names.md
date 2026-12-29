# SPEC-04-7: The worktrees that a command names

Status: Approved (2026-12-29)
Approval: content 2KZzYfL_Qc2H; rests on ../tp/TP-04-gate-before-code.md IDammMUf_UGC
Rests on: ../tp/TP-04-gate-before-code.md
Blocked by: none

## Summary
`src/shell/look.ts` gets its first function, `worktreesNamed`: the git worktree of a folder, and that of each path that the text of a command names. The words of the command only say where to look, never what was written. Nothing calls it yet. First of the two specs of step B-2 of TP-04.

Last change: 2026-12-24, first draft

## Rows

| B-2 | `worktreesNamed` and `changedSince` work, each tested alone, and no hook uses them yet | `src/shell/look.ts`, `src/shell/index.ts`, `scripts/mutation.ts` | none | none |
- B-2 tests, one by one: each way of writing of the Context, a file already changed, a file with an accent and a space, a nested worktree, a merge in progress, each kind of reflog entry of TD-1, a repository with no commit, and a git folder that is broken.

## Files
| Path | Create or change | Holds |
|---|---|---|
| `src/shell/look.ts` | Create | `worktreesNamed` (B-2) |
| `src/shell/index.ts` | Create | The door of the domain, one line: `export { worktreesNamed } from "./look.ts";` (B-2) |
| `scripts/mutation.ts` | Change | `"src/shell/index.ts"` and `"src/shell/look.ts"`, each with `["test/shell-look.test.ts"]`, after the last `src/review/` line of the `MAP` |
| `test/shell-look.test.ts` | Create | The cases under Test cases (B-2) |

## Reuses
- `scripts/paths.ts` `typed`: turns every backslash of a path into a slash. `samePath`: a path to compare with, resolved and without case on Windows. `src/` may import only this file and `format.ts` from `scripts/`.
- Precedent: SPEC-18-4-review-copy-and-question.md, a new file of a domain with its line in the `MAP`.

## Tests first
B-2, as the cases below in `test/shell-look.test.ts`, written before the code, each under the comment `// covers: chain/TP-04/B-2`. The file fails before the build because `src/shell/index.ts` does not exist.

## Test cases
A, B and S are new repositories (`git init -q`) in new folders of `realpathSync.native(tmpdir())`; the last folder of S is named "my repo". `b` and `s` are the paths of B and S with forward slashes. Where the path of the temporary folder itself has a space, the forms with no quotes, or with only a part in quotes, are left out of the test. An `afterAll` deletes H, the only folder outside it. Unless the case says otherwise the call is `worktreesNamed(<command>, A)`, and "finds B" means that it returns exactly `[A, B]`.
1. Each of these finds B: `` echo x > <b>/src/new.ts `` where "src" exists and the file does not; `cat > "<B>/src/a.ts"` with the path as the system writes it; `python -c "open('<b>/src/a.ts','w').write('x')"`; `node g.js --out=<b>/a.ts`; `Set-Content <B>/a.ts,<B>/b.ts -Value x`; `(cd <the path from A to B> && ls)`; and a command of two lines whose second is `echo x > <b>/a.ts`.
2. Each of these finds S: `` echo x > '<s>/a.ts' ``; the same with no quotes and `my\ repo` in place of `my repo`, that is, with a backslash before the space; and with only part of it in quotes, `echo x > <the folder above S>/"my repo/a.ts"`; and the same one between the lines `# don't` and `# it's done`. A repository T whose last folder is named "Tom's repo": `echo x > <the folder above T>/"Tom's repo/a.ts"` finds T.
3. A repository H in a new folder of `homedir()`, compared as `realpathSync.native` gives it, and without the repository of the home folder itself where there is one: `echo x > ~/<name of H>/a.ts` finds H, and so does `echo x > ~/"<name of H>/a.ts"`.
4. When the root of the disk of A has no folder "tmp" (`existsSync(resolve(A, "/tmp"))`), `echo x > /tmp/<path of B from the temporary folder>/a.ts` finds B. When the path of B begins with a letter and `:/`, the same path written `/<letter in lower case>/<rest>` finds B.
5. Only A, that is `[A]`: `ls`; `ls lib && echo a.ts nothing/at/all`, where "lib" is a folder of A; a command that names B 1,001 characters long as one word, which is `<b>/` and then `x` repeated; and A itself named in other letter case where `existsSync` finds it so.
6. From "lib" of A, and from "lib/gone", which does not exist, `ls` gives `[A]`. From a folder in no repository, `ls` gives `[]` and `ls <b>` gives `[B]`.
7. A folder "nested" of A whose `.git` is a file with any text: `ls nested` gives `[A, <A>/nested]`, and so does `ls nested/x.ts`. The word `nested` with no slash counts because it is a folder that exists. A folder "empty" of A that holds an empty folder ".git": `ls empty` gives `[A]`.
8. `rm <the path from A to B>/src/*.ts`, where "src" exists: finds B. A link in A to the folder "src" of B (`symlinkSync(<B>/src, <A>/link, "junction")`): `echo x > link/a.ts` finds B, and so does `rm link`; from a folder in no repository `rm <A>/link` gives A and B, in any order. With `<A>/link` as `cwd`, `ls` gives `[B]`.
9. `echo '//components/Button //nohost/share/a.ts' > x.ts` and `curl --url=//nohost/share`: `[A]`, both in less than 1 second. `echo x > /dev/stderr; echo y > src/NUL; echo z > src/CON`, where "src" is a folder of A: `[A]`. Where `existsSync("//localhost/" + <the drive letter of A> + "$/")` is true, as on the Windows of CI: with A written by that share as `cwd`, `echo x > <B written by that share>/a.ts` gives two worktrees.
10. A command of 150,000 characters, a heredoc of 5,000 lines like `const a = 'b'; foo("c d", 1);`, takes less than 5 seconds.

## Build
```ts
export function worktreesNamed(command: string, cwd: string): string[]; // absolute, each once, the one of cwd first
```
1. The words. The command is read in three ways, and every word of any of them counts:
   - cut at white space, line ends included, at `"`, `'` and backquotes, and at each of `; , | & < > ( )`;
   - cut only at `"`, cut only at `'`, and cut at both;
   - as a shell reads it: every match of ``/(?:\\ |"[^"]*"|'[^']*'|[^\s"'`;,|&<>()])+/g``, with each backslash-space turned into a space and then the two quotes around each quoted part taken out, while a quote of the other kind inside it stays (`"Tom's repo/a.ts"`). Read so the whole command and also each of its lines alone, since the apostrophes of two comments would else swallow what is between them.

   Trim each one; leave out the empty ones, those with more than 1,000 characters, and those that start with `//` once `typed`, unless they, with a `/` after them, start with the `//server/share/` with which `typed(cwd) + "/"` or `typed(homedir()) + "/"` starts, compared without case. Of a word that holds `=` take it whole and also what follows its first `=`, and leave out each of the two on its own by these rules. Keep each word once, so a long command costs few looks at the disk. Windows takes `//name/...` for a server: a comment such as `//components/Button` in the text of a command made it look for one, 2.7 seconds each.
2. The path of a word. A word with no slash or backslash counts only when `resolve(cwd, word)` is a folder that exists or a link (`lstat`). For any other, take `typed(word)`; then `~/` at its start is the home folder (`homedir()`), `/<letter>/` at its start is `<letter>:/` when `existsSync("<letter>:/")`, and `/tmp/` at its start is `tmpdir()` when `resolve(cwd, "/tmp")` does not exist; then `resolve(cwd, ...)`. It counts when it exists or the folder that would hold it does.
3. The worktree of a path: take the real path of it, or of the folder that would hold it when it does not exist, with `realpathSync.native`, so that a link leads to where the file really is. When the path itself is a link (`lstat`), the worktree of the real path of the folder that holds it counts too: `ln -s` or `rm` changes the link there. A link that leads to nothing gives only that one. For `cwd`, only the worktree of its real path; a `cwd` that is no longer there is read from the nearest folder above it that is. The worktree is the nearest folder from there that holds `.git` (a file, or a folder that holds `HEAD`, since git passes over any other): that one, then each folder above it. With none, the path gives nothing. Compare two with `samePath`. A short Windows name and its long form are then one.
4. No git call, and no branch on the operating system: ask the disk, as above. A word whose real path the system does not give, though it says that it is there, gives nothing: `/dev/stderr` on Linux, `src/NUL` on Windows. A look that the disk refuses (a character no path may have, a folder with no permission) counts as "not there" and never throws; the folder that would hold the path is still asked, so `rm ../w/src/*.ts` leads to `w`.
5. Add `.changeset/shell-worktrees.md`, an empty changeset, the two lines `---` and `---`: nobody notices this step. Leave `bun run typecheck` and `bun run format:check` passing.

## Done when
`bun test test/shell-look.test.ts --timeout 120000 && bun test test/mutation.test.ts test/borders.test.ts test/no-system-branches.test.ts --timeout 120000`

## Out of scope
What changed in a worktree (SPEC-04-8). Who calls it (SPEC-04-10, SPEC-04-11).

## Open questions
None.
