# SPEC-17-1: The timings setting, the timings file path and the inside-the-repository test

Status: Draft
Rests on: ../tp/TP-17-local-timings.md
Blocked by: none

## Summary

One run: a new module `scripts/timings.ts` with three pure functions: `timingsOn` (the key `timings` is the boolean true), `timingsFile` (the default file, or the setting SCRIPTORIUM_TIMINGS_FILE) and `insideRepo` (a path resolves inside the repository). It answers TD-4 and TD-5 of the TP and writes nothing yet.

Last change: 2026-12-21, first draft

One spec is one agent run: at most 80 lines, 3 files and one done command. Too big: split it into another spec, never add context. A spec decides nothing new.

## Rows
Quoted from: ../frd/FRD-17-local-timings.md
| FR-CHAIN-17-2 | IF | IF the key `timings` is absent or is any value but true THEN the system shall write no record and create no file. |
| FR-CHAIN-17-6 | always | The timings file shall be the file timings.log in the folder .scriptorium of the user's home folder, unless the setting SCRIPTORIUM_TIMINGS_FILE of that computer names another path. |
| FR-CHAIN-17-7 | IF | IF the path of the timings file, once `..` and links are resolved and a relative path is read from the repository root, is inside the repository THEN the system shall write no record, end with the result and exit code it has without timings, and print "timings: <path> is inside the repository; set a path outside it". |
| EX-3 | RULE-1 | negative | The key `timings` is the text "yes", then the number 1, then the text "true" | `drift` runs each time | no timings file exists |
| EX-14 | RULE-3 | positive | `timings` is true, the home folder is `<tmp>/home` and SCRIPTORIUM_TIMINGS_FILE is not set | `spec` runs on a spec of a chain of 20 documents, none suspect | `<tmp>/home/.scriptorium/timings.log` holds one record with command spec, documents 20 and suspect 0 |
| EX-15 | RULE-3 | positive | The setting names `<tmp>/logs/t.log`, outside the repository | `spec` runs | the record is in `<tmp>/logs/t.log` |
| EX-17 | RULE-3 | boundary | The setting names `<tmp>/repo-logs/t.log`, a sibling folder | `drift` runs | the record is written there |
| EX-18 | RULE-3 | negative | The setting names `<tmp>/repo-logs/../repo/t.log` | `drift` runs | no file is created and it prints the "inside the repository" line with that path |

## Files
| Path | Create or change | Holds |
|---|---|---|
| `scripts/timings.ts` | Create | `timingsOn`, `timingsFile` and `insideRepo` (FR-CHAIN-17-2, FR-CHAIN-17-6, FR-CHAIN-17-7) |
| `test/timings.test.ts` | Create | The tests of the rows above |
| `.changeset/timings-setting-and-path.md` | Create | A patch changeset: the first part of the local timings log (REQ-62) |

## Reuses
- `scripts/format.ts` `CONFIG`: the one config file path, `.scriptorium/config.json`, read the way `readFormat` reads it.
- `scripts/paths.ts` `samePath`: precedent for comparing paths on Windows and Linux; this spec compares resolved paths with `path.relative` instead (TD-5).

## Tests first
FR-CHAIN-17-2, FR-CHAIN-17-6, FR-CHAIN-17-7, EX-3, EX-14, EX-15, EX-17 and EX-18, written before the code, in `test/timings.test.ts`, each tagged `// covers: chain/FRD-17/EX-3` and so on. Each test makes `<tmp>` with `mkdtempSync(join(tmpdir(), "t-"))`, a repository folder `<tmp>/repo` and a config file in it. EX-3: `timingsOn` is false for the config values "yes", 1, "true", a missing file and a file that is not JSON, and true for the boolean true. EX-14: `timingsFile({}, "<tmp>/home")` is `<tmp>/home/.scriptorium/timings.log`. EX-15: with SCRIPTORIUM_TIMINGS_FILE set to `<tmp>/logs/t.log` the function returns that path, and `insideRepo` of it is false. EX-17: `<tmp>/repo-logs/t.log` is not inside `<tmp>/repo`. EX-18: `<tmp>/repo-logs/../repo/t.log` is inside, and so is `<tmp>/repo/logs/t.log` whose folder does not exist yet. A relative path is read from the repository root.

## Build
```ts
export function timingsOn(root: string): boolean; // true only when .scriptorium/config.json has "timings": true; any failure to read or parse means false
export function timingsFile(env: Record<string, string | undefined>, home: string): string; // env.SCRIPTORIUM_TIMINGS_FILE when not empty, else join(home, ".scriptorium", "timings.log")
export function insideRepo(file: string, root: string): boolean; // realpath of the nearest existing parent plus the rest of the name, then path.relative from the realpath of root; inside unless the result is absolute, "..", or starts with ".." and a separator
```
No function calls `process.exit` or prints.

## Done when
`bun test test/timings.test.ts`

## Out of scope
The project mark (SPEC-17-2), the record and the write (SPEC-17-3), the warnings (SPEC-17-4) and the summary (SPEC-17-5, SPEC-17-6).

## Open questions
None.
