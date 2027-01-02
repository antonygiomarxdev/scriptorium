# SPEC-04-13: What the shell check remembers of a command in the background

Status: Approved (2026-12-29)
Approval: content Wxdp5h913j6I; rests on ../tp/TP-04-gate-before-code.md nfjz9Pce0K5z
Rests on: ../tp/TP-04-gate-before-code.md
Blocked by: SPEC-04-8

## Summary
`src/shell/note.ts` keeps one small file for each worktree of a command that runs in the background: when it was last looked at, and which files the agent was told of. Nothing calls it yet. Step B-5 of TP-04.

Last change: 2026-12-24, first draft

## Rows

| B-5 | Notes are written, read back and dropped, and no hook uses them yet | `src/shell/note.ts`, `src/shell/index.ts`, `scripts/mutation.ts` | none | B-2 |

## Files
| Path | Create or change | Holds |
|---|---|---|
| `src/shell/note.ts` | Create | `Note`, `readNotes`, `writeNote`, `dropNotes` (B-5) |
| `src/shell/index.ts` | Create or change | The door also passes on those four (B-5) |
| `scripts/mutation.ts` | Change | `"src/shell/note.ts": ["test/shell-note.test.ts"]`, after the line of `"src/shell/look.ts"` in the `MAP` |
| `test/shell-note.test.ts` | Create | The cases under Test cases (B-5) |

## Reuses
- `scripts/paths.ts` `samePath`: a path to compare with, resolved and without case on Windows.
- `src/review/record.ts` `writeRecord`, `readRecord`: how a domain keeps a small JSON file and reads a broken one as none.

## Tests first
B-5, as the cases below in `test/shell-note.test.ts`, written before the code, each under the comment `// covers: chain/TP-04/B-5`. The file fails before the build because the door does not export `readNotes`.

## Test cases
Before the first case the test sets TEMP, TMP and TMPDIR of its own process to a new folder T, and an `afterAll` puts the old values back, deletes from `process.env` those that were not set, and deletes T. W1 and W2 are folders of T that hold a file ".git". HOME is "scriptorium-shell" in `tmpdir()`. A note is `{ worktree, since, told }`.
1. `readNotes("s")` with nothing written: `[]`. After `writeNote("s", { worktree: W1, since: 5, told: ["src/a.ts"] })` and one for W2: both, in any order, equal to what was written; `readNotes("other")` is `[]`. There are exactly two files in "HOME/s", each ending in ".json".
2. Written again for W1 with `since: 9`: one note of W1, with 9. When `samePath` gives the same for W1 and for W1 in upper case, written for that spelling: still one note of W1.
3. A file "HOME/s/x.json" that holds `{`, and "HOME/s/y.json" that holds `JSON.stringify({ worktree: W1 })`: `readNotes` leaves both out and gives the others.
4. The ".git" of W2 is deleted: `readNotes("s")` gives only the note of W1, and the file of W2 is gone from the disk.
5. `dropNotes("s")`: `readNotes("s")` is `[]`, "HOME/s" is gone, and the notes of another session stay. `dropNotes` of a session with no note does nothing. With `""` and with `".."`: `writeNote` writes no file, and `dropNotes` leaves T and the notes of the other sessions.
6. Old ones. "HOME/old" holds a note of W1 whose file was last written 8 days ago (`utimesSync`), and "HOME/live" one of 6 days ago. `writeNote("new", ...)`, the first of its session, deletes the first and keeps the second. A second `writeNote("new", ...)`, after "HOME/old2" gets a note of 8 days ago, deletes nothing.

7. Two at the same time, in the session "t", each child started with `env: { ...process.env }`: the note of W1 is written once; a child process (`process.execPath -e`) reads its file with `readFileSync` without pause until a file "stop" stands in T, and prints a line after its first read; after that line the test calls `writeNote` for it 100 times and then writes "stop": no error, and every text that the child read parses; a read that the system refuses is no text, and the child reads again. Once the child has ended, one more write is what `readNotes` gives, and no `.tmp` is left. Then a second child writes notes of the session "d" without pause until a file "stop2" stands in T, and prints a line after the first; after that line the test calls `dropNotes("d")` 40 times and writes "stop2": neither throws, and the child ends with exit code 0. `writeNote` throws when HOME is a file; then that file is deleted.
8. Where the disk keeps modes, that is, where a file given `0o640` reads back so, after `writeNote("s", ...)`: HOME has the mode `0o1777` and "HOME/s" `0o700`.

## Build
```ts
export type Note = { worktree: string; since: number; told: string[] }; // since in ms; told, paths relative to the worktree
export function readNotes(session: string): Note[];
export function writeNote(session: string, note: Note): void;
export function dropNotes(session: string): void;
```
1. A note is the file `scriptorium-shell/<session>/<hash>.json` in `tmpdir()`, asked at each call and not once when the module loads. `<hash>` is the first 16 characters of the SHA-256, in hexadecimal, of `samePath(note.worktree)`. One file for each worktree, because one for all would lose the worktree that another hook had just added.
2. `readNotes` reads every `.json` file of the folder of the session. One that cannot be parsed, or whose three fields are not a text, a number and a list, counts as none and stays. A note whose worktree no longer holds `.git`, a file or a folder, is deleted and left out.
3. `writeNote` makes the folders it needs. The one that makes `scriptorium-shell` then gives it the mode `0o1777` with `chmodSync`, since on Linux the users of a computer share the temporary folder, and the folder of a session is made with `0o700`. It writes `<hash>.<process id>.tmp` beside the file and renames it over the file, so that another hook never reads half a note. When the folder of the session does not exist yet, it first deletes every `.json` and `.tmp` file that was last written more than 7 days ago in the folder of any session. Each step of this, the listing too, is tried once and then passed over, so that the folders of other users cost no time. It enters `scriptorium-shell` and the folders in it only when `lstat` calls them a folder, never a link that another user may have left there, and a folder left empty stays. Hooks run at the same time: in the three functions, a step on the disk that the system refuses (a read, a write, a rename or a delete, because another hook uses that file, added one to the folder or deleted it, or because the note is of another user) is tried again, 20 times with 25 ms between, and then passed over, with its `.tmp` deleted. A write is tried again from the making of the folder; a read of what is not there gives none at once. None of it is an error but one: when a note cannot be written after the 20 tries (with 5 tries, one of the first 100 writes was refused each time while another process read the file without pause), `writeNote` throws `its note cannot be written in <folder of the session>`.
4. `dropNotes` deletes the folder of the session, and does not fail when there is none. When `session` is not `/^[\w-]+$/`, as an empty text or `..`, the three functions do nothing and `readNotes` gives `[]`, since the folder would be another one.
5. No git call, no branch on the operating system. Add `.changeset/shell-notes.md`, an empty changeset, the two lines `---` and `---`. Leave `bun run typecheck` and `bun run format:check` passing.

## Done when
`bun test test/shell-note.test.ts --timeout 120000 && bun test test/mutation.test.ts test/borders.test.ts test/no-system-branches.test.ts --timeout 120000`

## Out of scope
When a note is written, and what is told by it (SPEC-04-14).

## Open questions
None.
