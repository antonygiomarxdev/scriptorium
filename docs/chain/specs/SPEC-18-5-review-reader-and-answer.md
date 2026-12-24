# SPEC-18-5: The reader is started and its answer is read

Status: Approved (2026-12-24)
Approval: content IDG-m57iU8Up; rests on ../tp/TP-18-reviewed-before-approval.md 9u3dxUzxUhXi
Rests on: ../tp/TP-18-reviewed-before-approval.md
Blocked by: SPEC-18-4

## Summary

`src/review/reader.ts` gets its second half: `claudeReader` starts Claude Code in the copy with read-only tools and returns its final message, and `readAnswer` splits that message into the number of gaps and the answer. Nothing calls them yet; step B-5 does. Second of the two specs of step B-4 of TP-18.

Last change: 2026-12-23, gaps of its first reading closed

One spec is one agent run: at most 80 lines, 3 files and one done command. Too big: split it into another spec, never add context. A spec decides nothing new.

## Rows

| B-4 | The copy, the question, `claudeReader` and the reading of an answer work, each tested alone | `src/review/reader.ts`, `scripts/mutation.ts` | none | none |

## Files
| Path | Create or change | Holds |
|---|---|---|
| `src/review/reader.ts` | Create or change | SPEC-18-4 creates it; this run adds `Reader`, `claudeReader`, `readAnswer` and changes nothing else in it (B-4) |
| `scripts/mutation.ts` | Change | `"test/review-reader.test.ts"` added to the list of `"src/review/reader.ts"` in the `MAP` |
| `.changeset/review-reader.md` | Create | An empty changeset, the two lines `---` and `---`: nobody notices this step |
| `test/review-reader.test.ts` | Create | The cases under Test cases (B-4) |

## Reuses
Nothing to reuse: no script starts Claude Code or reads its answer.
- Precedent: SPEC-16-1-format-wait-check.md, a new file with its line in the `MAP`.

## Tests first
B-4, as the cases below in `test/review-reader.test.ts`, written before the code, each under the comment `// covers: chain/TP-18/B-4`. The file fails before the build because `src/review/reader.ts` exports neither function. No test may start the real `claude`: it is paid.

## Test cases
`claudeReader` runs only in a child process. Bun looks a command up in the PATH its process was started with, so changing `process.env.PATH` inside the test does nothing and the real `claude` starts. For each case make a temporary folder BIN and an empty one COPY. BIN holds:
- `fake.ts`, which writes its arguments (`process.argv.slice(2)`), `process.cwd()` and all of stdin as JSON to `call.json` in BIN, then writes the stdout and stderr of the case and sets `process.exitCode`.
- `claude.cmd`, the line `@"%FAKE_BUN%" "%~dp0fake.ts" %*` (`%~dp0` is its own folder; `cmd.exe` may misread an accent written in the file), and `claude`, made executable with `chmodSync`: `#!/bin/sh`, then `exec "<process.execPath>" "<BIN>/fake.ts" "$@"`. Write both on every system, with the full path of Bun, since no other program is on the PATH.
- `run.ts`, which imports `claudeReader` by its full path, written with `JSON.stringify`, and prints as JSON its result for COPY and `claude-sonnet-5-6`.

Start `run.ts` with `process.execPath` and, as `env`, `process.env` without any key that is PATH in upper or lower case, plus `PATH` set to BIN alone and `FAKE_BUN` set to `process.execPath`; give it the text `x` on stdin. OK is `{"type":"result","subtype":"success","result":"a\nRESULT: OK"}`.

1. Stdout OK: the result is `{ text: "a\nRESULT: OK" }`; the working folder was COPY (compare real paths), stdin was empty, and the arguments were exactly `-p`, `Follow the instructions in .review-doc/ask.md`, `--model`, `claude-sonnet-5-6`, `--effort`, `medium`, `--restricted`, `--tools`, `Read,Grep,Glob`, `--strict-mcp-config`, `--output-format`, `json`. Stdout `[{"type":"system"},OK]` gives the same result.
2. `{ error }`: the OK object with the result `Not logged in`, stderr `x` and exit code 1 gives `Not logged in`. Subtype `error_max_turns` with no result and stderr `too many turns\n` gives `too many turns`. Empty stdout, stderr `error: unknown option '--restricted'\n` and exit code 1 give that line without the line end. Stdout `not json`, `null` or `[null]`, and no stderr, give `""`. With `PATH` set to `""` the error holds `claude`: `Bun.spawn` throws, and `claudeReader` does not.
3. `readAnswer`, FINE standing for `it can be built as it is`:
   - FINE, then `RESULT: OK`: `{ gaps: 0, answer: FINE }`. `RESULT: OK` alone: the same.
   - `It can be built as it is.`, a blank line, `1. MINOR x`, a blank line, `RESULT: OK` and two blank lines: gaps 0, and the answer is the first three lines as they are.
   - `1. MINOR x`, then `RESULT: OK`: gaps 0, and the answer is FINE, a blank line and `1. MINOR x`.
   - `1. MUST early`, `2. MUST early`, a blank line, `Sorted:`, `1. **MUST** a`, `   1. MUST nested`, `2. MUST: b`, `3. MINOR c`, then `RESULT: GAPS 2`: gaps 2, and the answer is all but the last line. `1. MUST a` and `RESULT: GAPS 1` with `\r\n` line ends: gaps 1, answer `1. MUST a`. `1. __MUST__ a` and `RESULT: GAPS 1`: gaps 1. `1. MUST a`, `1.5 MB is over the limit` and `RESULT: GAPS 1`: gaps 1, and the answer is the first two lines.
   - `undefined` for: `looks good`; the empty text; `1. MUST a` with `RESULT: OK`, and with `RESULT: GAPS 2`; `1. __MUST__ a` with `RESULT: OK`; `1. MINOR a` with `RESULT: GAPS 0`; `MUST a` with `RESULT: GAPS 1`; `1. MUSTARD` with `RESULT: GAPS 1`; FINE with `**RESULT: OK**`, and with `RESULT: OK.`; `RESULT: OK` followed by `Thanks`.

## Build
```ts
export type Reader = (copy: string, model: string) => Promise<{ text: string } | { error: string }>;
export const claudeReader: Reader;
export function readAnswer(text: string): { gaps: number; answer: string } | undefined;
```
1. `claudeReader`: `Bun.spawn` with `claude` and the arguments of case 1, `cwd` the copy, stdin `"ignore"`, stdout and stderr `"pipe"`, read both while it runs. Keep the question out of the arguments: Bun refuses a line break, a double quote and `% & | < > ^` for a `.cmd` file. The JSON is one object, or an array whose item of type `result` counts. `{ text }`, the `result` unchanged, only when the exit code is 0, `subtype` is `success` and `result` is a text that is not empty. Else `{ error }`: the `result`, unchanged, when it is such a text, else stderr trimmed; when `Bun.spawn` throws, the message. Output that holds no such object, `null` too, is `{ error }`, never a throw. No time limit, budget or second try.
2. `readAnswer`: the last line that is not blank must be exactly `RESULT: OK`, or `RESULT: GAPS n` with n from 1 up. The list starts at the last line that matches `/^1\.\s/`; count from there the lines that match `/^\d+\.\s+[*_]*MUST(?![A-Za-z0-9])/`; with no such start the count is 0. When that is not n, or 0 for OK, return `undefined`. `answer` is the text above the last line, trimmed, with `\n` line ends. For OK, when it does not start with FINE in any case of letters, put FINE and a blank line before it, or FINE alone when it is empty.

No branch on the operating system. Leave `bun test test/review-copy.test.ts`, `bun run typecheck` and `bun run format:check` passing.

## Done when
`bun test test/review-reader.test.ts --timeout 120000 && bun test test/mutation.test.ts test/borders.test.ts --timeout 120000`

## Out of scope
The door `src/review/index.ts`, the type `Facts`, the lines printed and the exit code (step B-5). The record (SPEC-18-3). A review with the real reader (step B-7).

## Open questions
None.
