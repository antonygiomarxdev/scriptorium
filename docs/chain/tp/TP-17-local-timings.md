# Technical Proposal: Local timings

Status: Approved (2026-12-21)
Approval: content w3ZZ_eDZi4v4; rests on ../frd/FRD-17-local-timings.md KygEJejEXE2J; rests on ../../tp/TP.md P_6uwzV11KDy

## Summary

A record is one JSON line written by a process exit handler in the main block of scripts/check.ts, so no command's output or exit code changes (FR-CHAIN-17-1, FR-CHAIN-17-8).
The file is `timings.log` in `.scriptorium` of the home folder unless SCRIPTORIUM_TIMINGS_FILE names another path, and a path resolved inside the repository is refused (FR-CHAIN-17-6, FR-CHAIN-17-7).
The project mark is the first 8 characters of the oldest root commit id (FR-CHAIN-17-4).
The summary reads the whole file and prints medians per command and chain size, then re-approval runs per mark (FR-CHAIN-17-9, FR-CHAIN-17-10).

Last change: 2026-12-21, code moved to src/timings/ with one file per part (TD-8 of the cross-cutting TP), awaiting approval

Rests on [FRD-17](../frd/FRD-17-local-timings.md); the cross-cutting choices are in [the cross-cutting TP](../../tp/TP.md).

## Context

The repository has a main block in scripts/check.ts (`if (import.meta.main)`) that reads the command name, computes a `project` root, and ends each branch with `finish()`, which calls `process.exit(0)` or `process.exit(1)`, or with its own `process.exit(...)`. scripts/drift.ts exports `driftReport` and `driftFails`; `driftFails` returns as fails the drift entries whose cause is not "missing". scripts/check.ts exports `chainStatus`, which lists the chain documents. scripts/format.ts exports the `CONFIG` constant (`.scriptorium/config.json`) and `readFormat`, which reads that file with JSON.parse; `legacyAdrsThrough` in the same file shows the pattern for a second key: missing file or unreadable JSON gives undefined. scripts/paths.ts exports `toPosix`, `typed` and `samePath`.

The FRD asks for an opt-in log of the runs of `drift`, `approve`, `clear` and `spec` with six fields and no names (FR-CHAIN-17-1, FR-CHAIN-17-3), a project mark from the oldest root commit (FR-CHAIN-17-4), no record for a repository with no commit or a shallow clone (FR-CHAIN-17-5), a file outside the repository with one override setting (FR-CHAIN-17-6, FR-CHAIN-17-7), no change to a result on any failure (FR-CHAIN-17-8), a summary per command, chain size and re-approval run (FR-CHAIN-17-9, FR-CHAIN-17-10), tolerance for bad entries (FR-CHAIN-17-11), no network (FR-CHAIN-17-12), only the four commands and never `check.ts timings` writing (FR-CHAIN-17-13), and a message with exit 0 when there is nothing to summarize (FR-CHAIN-17-14). This TP settles the six questions the FRD left to it: record layout, where the write happens, the mark, the config key and file, the inside-repository test, and how the summary reads the file.

Sources: REQ-62, accepted with D-69, and D-71 for the mark and the `clear` record.

Constraints: Bun is the runtime and the test runner, there is no build step, and no new dependency is added. The scripts import from `node:fs`, `node:path` and `node:child_process`; `node:os` is not imported by a script today (only by tests, for `tmpdir`), and `os.homedir()` is the one use this proposal adds.

## Decisions

### TD-1: How one record is laid out in the timings file
- **Option A** One JSON object per line with keys `at`, `cmd`, `ms`, `docs`, `suspect`, `mark`: `at` is UTC to the second (for example `2026-12-20T10:00:00Z`), `cmd` is the command text, `ms`, `docs` and `suspect` are whole numbers, `mark` is 8 characters.
- **Option B** Tab-separated fields in the same order. Cost: a field holding a tab or a newline needs an escaping rule of its own, and the validation of FR-CHAIN-17-11 splits by position, so one extra tab in a hand-edited line shifts every later field and yields a record with a wrong `docs`.
- **Option C** CSV. Cost: quoting and doubled quotes on write and parse, a header line to skip or count as a skipped entry, and every comma in a text field is a case to test.

Chosen: Option A, because a line is accepted or rejected as a whole by JSON.parse, the six-field validation of FR-CHAIN-17-11 reads each key by name with no position or escaping rules, and the fixed-width UTC text of `at` sorts in time order as text, which FR-CHAIN-17-10 needs. ADR: none: not architecturally significant

### TD-2: Where the write happens
- **Option A** A process `exit` handler registered once in the main block of scripts/check.ts when the command is one of the four (`drift`, `approve`, `clear`, `spec`), with the duration started at the top of the main block; at the end the handler computes the counts, checks the path and appends with `appendFileSync` inside try/catch.
- **Option B** Wrapping each of the four command branches. Cost: four edit sites, and an exit path added later (a new early `process.exit` or a new call to `finish`) is missed in one of them without any test noticing.
- **Option C** A separate wrapper script that runs check.ts. Cost: a second process per command, so the start time about doubles; and scripts/cli.ts spawns check.ts directly with the command name, so the wrapper would have to be called from cli.ts and from every other caller.

Chosen: Option A, because in the main block `finish()` ends with `process.exit(1)` or `process.exit(0)`, the approve/clear branch ends with `process.exit(0)` or `process.exit(1)` in its catch, and a process `exit` handler runs on `process.exit`, so one registration sees all four commands whatever their result; the handler cannot change the exit code unless it sets one, so it never does. It computes the document count from `chainStatus` and the suspect count from `driftReport` (scripts/drift.ts) when the run ends, after the duration was taken, so that work is not counted in `ms`, and it does that work only when `timings` is true. ADR: none: not architecturally significant

### TD-3: How the project mark is derived
- **Option A** The first 8 characters (string order) of the smallest id printed by `git rev-list --max-parents=0 HEAD`; no record when `git rev-parse --is-shallow-repository` prints true or when there is no commit. The scripts already call git through `execFileSync` from `node:child_process`: scripts/check.ts (`git ls-files`), format-wait.ts, history.ts, rework.ts and testfiles.ts.
- **Option B** A hash of the remote URL: two clones of one repository with different remotes get different marks, and a repository with no remote has none, so EX-11 would fail for both clones.
- **Option C** A random id written into the config file on first run: a config file in git is shared, but a clone made before the id was added gets a different one, and the id is derived from nothing in the repository, so EX-11 would fail.

Chosen: Option A, because FR-CHAIN-17-4 fixes the mark to the oldest root commit, every clone computes the same value with no stored state, and 8 characters of a commit id spell no project name. ADR: none: not architecturally significant

### TD-4: The config key, the default file and the path setting
- **Option A** Key `timings` in `.scriptorium/config.json`, true only when the value is the boolean true (any other value means off), read the way scripts/format.ts reads the file (same `CONFIG` constant, same JSON.parse of `readFileSync`, missing or unreadable file means off); default file `~/.scriptorium/timings.log` built with `os.homedir()`, overridden by the environment setting SCRIPTORIUM_TIMINGS_FILE.
- **Option B** XDG folders on Linux and LOCALAPPDATA on Windows. Cost: two rules, one per system, so the compatibility check QC-3 has two defaults to test and two code paths in the default path function.
- **Option C** A config key for the path. Cost: the path is committed with the config and is wrong on another computer, and a path written in the repository config works against FR-CHAIN-17-6, which puts the file outside the repository.

Chosen: Option A, because FR-CHAIN-17-6 names `timings.log` in `.scriptorium` under the home folder and SCRIPTORIUM_TIMINGS_FILE as the override; sharing `CONFIG` and the JSON parse with format.ts gives one reader for the one config file, a missing or broken file means off instead of a new failure, and accepting only the boolean true keeps EX-3 true for both "yes", 1 and "true". ADR: none: not architecturally significant

### TD-5: How to tell that the timings path is inside the repository
- **Option A** Compare strings: the path starts with the repository root. Cost: a sibling folder `repo-logs` has the prefix of `repo`, so EX-17 would be refused wrongly, and `repo-logs/../repo/t.log` passes a prefix test, so EX-18 would write inside the repository.
- **Option B** Resolve with `realpath` of the nearest existing parent and add the rest of the name, then `path.relative` from the `realpath` of the repository root; the path is inside when the relative path is not "..", does not start with ".." plus a separator, and is not absolute (on Windows a path on another drive gives an absolute relative path).

Chosen: Option B, because EX-16 refuses a path inside, EX-17 keeps a sibling folder outside and EX-18 refuses a path that only lands inside after `..`; the nearest existing parent works when neither the file nor its folder exists yet, as in EX-16. ADR: none: not architecturally significant

### TD-6: How the summary reads the timings file
- **Option A** Read the whole file with `readFileSync`, split on newlines, parse each line with JSON.parse and validate it against FR-CHAIN-17-11, then bucket and take medians in memory.
- **Option B** Stream the file line by line. Cost: a chunk splitter that keeps partial lines and a decoder, for a file that is small by arithmetic: a record is about 90 bytes, so 100 runs a day for a year is 36,500 records, about 3.3 MB of text.

Chosen: Option A, because 3.3 MB is read in one call, the summary needs all records in memory anyway to bucket them per command and size (FR-CHAIN-17-9) and to order them per mark (FR-CHAIN-17-10), and one read gives one failure path (FR-CHAIN-17-14). ADR: none: not architecturally significant

## Architecture

```mermaid
flowchart TD
  A["check.ts main block: timer starts"] --> B["drift, approve, clear or spec runs"]
  B --> C["process exit handler registered once"]
  C --> D["src/timings/"]
  D --> E["config key timings"]
  D --> F["git: root commits, shallow check"]
  D --> G["timings file: append one line"]
  H["check.ts timings"] --> D
  D --> I["summary printed to standard output"]
```

The main block of scripts/check.ts starts the timer at its top, registers the exit handler once when the command is one of the four, and gets a new `timings` line in the USAGE list and a new branch that calls the summary and exits 0. The `project` constant at the top of the main block is the root given to `status`, `drift`, `trace` and `migrate`, else the project folder above the document in the first argument, else "."; the handler reads the config and counts from `project`. `approve` and `clear` compute their own root in their branch with `projectRoot(a)` and the fallback argument `b`, which equals `project` whenever the document path has a `docs/` folder above it, as in every example; the spec writer confirms the root for the fallback form. scripts/cli.ts spawns check.ts with the command name for any command that is not in `OWN`, so `timings` already reaches check.ts; the spec writer reads cli.ts to decide whether its usage line needs `timings`.

The new folder `src/timings/` (TD-8 of the cross-cutting TP) holds one file per part and a door, `index.ts`, that exports what check.ts uses; no part calls `process.exit`: `config.ts` (the config key reader, `timings` true, using `CONFIG` from format.ts, the file path and the path test with `realpath` plus `path.relative`), `mark.ts` (git root commits and the shallow check), `record.ts` (build and append one line, and the warnings), `summary.ts` (read, validate, bucket, median) and `runs.ts` (re-approval runs). check.ts imports only from `src/timings/index.ts` and only registers the handler and dispatches `timings`. Tests sit flat in `test/`, one file per part: `test/timings-config.test.ts`, `test/timings-mark.test.ts` and so on, because `scripts/affected.ts` places only `test/<name>.test.ts`.

The exit handler: when the command is one of the four, it reads `timings` from the config of `project`; when that is true it computes the duration from the timer, the document count from `chainStatus(project).docs.length`, the suspect count as the number of entries of `driftReport(project)` whose cause is "parent", and the mark, checks the path, and appends one record. All of it sits in try/catch: a throw writes nothing and prints nothing.

## Information

| Field | Type | Example |
|---|---|---|
| `at` | UTC date and time to the second, text | `2026-12-20T10:00:00Z` |
| `cmd` | one of the four commands, text | `drift` |
| `ms` | whole number, duration of the run | `1200` |
| `docs` | whole number, documents `status` lists | `20` |
| `suspect` | whole number, suspect documents at the end | `3` |
| `mark` | 8 characters | `9f1c2a7b` |

Where kept: the file of TD-4, one JSON object per line, append only, one line per run of the four commands. What is read: the config key `timings`, git (the root commits and the shallow answer), and the documents `chainStatus` and `driftReport` give.

## Interfaces and contracts

- Config key `timings`: boolean true only in `.scriptorium/config.json`; absent, unreadable, or any other value means no record and no file (FR-CHAIN-17-2). Contract tests: EX-2, EX-3.
- Environment setting SCRIPTORIUM_TIMINGS_FILE: names the file instead of the default of FR-CHAIN-17-6. Contract tests: EX-14, EX-15.
- Exit handler: never changes the exit code, never throws, writes nothing on FR-CHAIN-17-5 or FR-CHAIN-17-7, and the command's result and exit code stay as without timings on FR-CHAIN-17-8. Contract tests: EX-6, EX-7, EX-19, EX-20 for the unchanged result; EX-12, EX-13, EX-16, EX-18 for no record.
- Warnings, cited by id and never copied here: FR-CHAIN-17-7 (path inside the repository), FR-CHAIN-17-8 (write failed), FR-CHAIN-17-11 (skipped entries), FR-CHAIN-17-14 (no records). Contract tests: EX-16, EX-18; EX-19, EX-20; EX-28, EX-29; EX-29.
- `check.ts timings`: prints to standard output, in the command order of FR-CHAIN-17-9 and the chain sizes of that row in ascending order, then the re-approval lines of FR-CHAIN-17-10, ending in the skip and no-records lines of FR-CHAIN-17-11 and FR-CHAIN-17-14. Contract tests: EX-21, EX-22, EX-23; EX-24, EX-25, EX-26, EX-27; EX-28, EX-29.
- No other command and not `check.ts timings` writes a record (FR-CHAIN-17-13). Contract tests: EX-4.

## Threat model

Assets: the log content and the user's results, meaning the output and exit code of a check. A record holds the six fields and no file, folder, project or person name; the mark comes from a commit id (EX-8). The log never leaves the machine: no network call is made for a record (FR-CHAIN-17-12, EX-30, EX-31).

Who could attack: a person editing the log or the setting, or an accidental bad value. A crafted SCRIPTORIUM_TIMINGS_FILE with `..` or a link into the repository is stopped by the path test of TD-5 (EX-16, EX-18). A path that is a folder, or that sits under a regular file, gives the FR-CHAIN-17-8 warning and changes no result (EX-19, EX-20). A hand-edited or truncated line is skipped and counted by FR-CHAIN-17-11 (EX-28).

Two runs appending at once: `appendFileSync` of one short line. A short line is normally written in one write on a local disk, but that is not a promise of the operating system; if it interleaves, the line is broken, the reader skips it and counts it by FR-CHAIN-17-11 (accepted).

File growth is accepted: about 3.3 MB after a year of 100 runs a day; rotation is a later request.

## Testing

Tests first, written from the FRD-17 examples EX-1 to EX-31 without the code in view, in one test file per part, `test/timings-<part>.test.ts`, beside `test/drift.test.ts` and `test/format-wait.test.ts`. Each test carries a `// covers: chain/FRD-17/EX-n` tag, one tag per example.

Groups: the write side, EX-1 to EX-20 and EX-30; the summary side, EX-21 to EX-29; and no network, EX-31. Each test makes `<tmp>/repo` and `<tmp>/home`, sets HOME and USERPROFILE in the environment of the spawned command so the real home is never touched, and `<tmp>` is the fresh folder of the FRD examples. EX-11 uses a second clone, EX-12 a repository with no commit, EX-13 a shallow clone. The repository's tests run check.ts as a subprocess with Bun.spawn or spawnSync, and some with a `--preload` file (see test/check.test.ts, test/graph.test.ts, test/drift.test.ts). For EX-30 and EX-31 the test uses a preload of that kind: the test replaces the network functions it can reach and counts the calls, making each call throw for EX-30.

Gates: `bun test`, `bun run typecheck`, and `bun scripts/check.ts trace`, which reads the covers tags of the test files against the ids the FRDs define, prints NOTE lines for rows not tagged yet and FAIL for a dead tag or an untagged row with no waiver, and exits 1 on a fail. Mutation scope: `scripts/timings.ts`.

## Risks

- The exit handler runs after `process.exit` has been called, including after a failing `finish()` and after the catch of approve or clear, so the counts must be computed without throwing: the whole handler body is inside try/catch, and anything it throws writes no record and prints nothing.
- Computing the document and suspect counts again adds time to a project with `timings` on: `chainStatus` and `driftReport` read the chain at the end of the run. FRD-17 QC-2 bounds the added time at 100 ms, measured once at approval, not in CI.
- A document edited after approval (cause "body") is not counted as suspect: the FRD text of FR-CHAIN-17-3 says "suspect" and the drift report calls the parent cause "suspect", so the count is the parent cause only.
- `git` missing on PATH: no mark, so no record. FR-CHAIN-17-5 names a repository with no commit; a missing git fails the same way and the FRD does not name that case.
- `src/` is a new root: `tsconfig.json` `include`, the `files` list of `package.json` and the mutation map of `scripts/mutation.ts` (`onDisk` reads only `scripts/`) must name it, and the border test of TD-8 must exist, before the first part is built, in one ops spec; without it the typecheck skips the new code and the nightly run reports no file for it.
- Windows path case and `\` separators: the examples use `<tmp>` paths, and the path test of TD-5 works on `realpath` values passed to `path.relative`, so a separator difference cancels out. The spec writer adds a Windows case test next to the repository's `samePath` helper in scripts/paths.ts, which lowercases on win32.

## Open questions

None.
