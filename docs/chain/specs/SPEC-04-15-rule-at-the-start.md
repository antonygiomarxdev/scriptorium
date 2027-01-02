# SPEC-04-15: The agent hears the rule when its session starts

Status: Approved (2026-12-29)
Approval: content pKbkqqTcUkP2; rests on ../tp/TP-04-gate-before-code.md nfjz9Pce0K5z
Rests on: ../tp/TP-04-gate-before-code.md
Blocked by: SPEC-04-6, SPEC-04-14

## Summary
`scripts/hook-start.ts` prints the rule of the gate at every start of a session inside a project, and Claude Code adds it to what the agent reads. Step B-7 of TP-04.

Last change: 2026-12-24, first draft

## Rows
Quoted from: ../frd/FRD-04-gate-before-code.md

| EX-49 | RULE-9 | positive | A project of format 2 or later, or one whose .scriptorium/config.json cannot be read | a session starts, resumes, is cleared or is compacted in it or in a folder inside it | what the agent reads says what FR-CHAIN-04-9 lists, with the names of the request skill and of the Short path line |
| EX-50 | RULE-9 | boundary | A format 1 project, or a folder with no project | a session starts in it | the start hook says nothing |
| EX-51 | RULE-6 | positive | The plugin is installed | its hook configuration is read | the shell check runs when a command of Bash, PowerShell or Monitor ends, worked or failed, and the agent does not wait for it; it also runs at the end of a turn, and there the agent waits; the start hook runs at every start of a session |

## Files
| Path | Create or change | Holds |
|---|---|---|
| `scripts/hook-start.ts` | Create | The hook under Build (EX-49, EX-50) |
| `hooks/hooks.json` | Change | `SessionStart`: the part of EX-51 about the start of a session |
| `scripts/mutation.ts` | Change | `"scripts/hook-start.ts": ["test/hook-start.test.ts"]`, before the line of `"scripts/hook-stop.ts"` in the `MAP` |
| `test/hook-start.test.ts` | Create | The cases under Test cases (every row) |

## Reuses
- `scripts/format.ts` `readFormat`: the pin, or an error when it cannot be read.
- Built by an earlier spec: `projectOf(abs)` of scripts/hook-doc-check.ts and the helpers of test/gate-project.ts (SPEC-04-6).

## Tests first
EX-49, EX-50, EX-51, as the cases below in `test/hook-start.test.ts`, written before the code, each under a comment `// covers: chain/FRD-04/EX-n` with the id it names. The file fails before the build because the hook does not exist. Write the text of Build in the test as a literal.

## Test cases
P is `repo(chain(5))`. A call is `hook("hook-start.ts", { cwd, source })`. "The rule" means exit code 0, the text of Build and one line end on stdout, and nothing on stderr. "Nothing" means exit code 0 and nothing printed.
1. EX-49: P with `source` `startup`, `resume`, `clear` and `compact`, and with no `source`: the rule. From a folder "src/x" of P: the rule. `chain(2)` in a repository, and the files of `chain(5)` in no repository: the rule.
2. EX-49: ".scriptorium/config.json" of P holds `{`: the rule. A folder "bad" of P whose `.git` is a file that holds `nonsense`, as `cwd`: the rule, since git cannot say whose folder it is.
3. EX-49: the input `{`, with P as the folder of the process: the rule. The same with a folder in no project: nothing.
4. EX-50: `repo(chain(1))`: nothing. A repository with no "docs/PRODUCT.md": nothing. A folder in no repository: nothing.
5. EX-51: "hooks/hooks.json" holds in `SessionStart` one entry, with no `matcher` and one hook: `type` `command`, `command` `bun`, `args` `["${CLAUDE_PLUGIN_ROOT}/scripts/hook-start.ts"]`, no `asyncRewake`. And all the hooks of EX-51 together: `hook-shell.ts` stands in `PostToolUse`, `PostToolUseFailure` and `Stop`, with `asyncRewake` in the first two only.

## Build
```text
This project uses Scriptorium. A file outside docs/ and the tests is changed, with any tool or from the shell, only when an approved spec names it in its Files table or an accepted request holds a "Short path:" line for it. When neither exists, write the request first (/scriptorium:request), show it to the owner and wait: only the owner approves.
```
1. That text is one line, word for word: it was measured with real sessions, so a comment beside it says to measure again before changing it.
2. The folder is `cwd` of the input; when the input cannot be parsed or gives none, `process.cwd()`. The project is `projectOf(join(folder, "x"))`. Print the rule when there is a project whose pin is 2 or more, and also when `projectOf` or `readFormat` throws. Else print nothing. Always exit 0.
3. Print to stdout, which is what Claude Code adds to what the agent reads; `hook-shell.ts` and `hook-gate.ts` use stderr.
4. Add `.changeset/rule-at-the-start.md`, a minor: a session that starts in a project is told the rule of the gate before its first command. No branch on the operating system. Leave `bun run typecheck` and `bun run format:check` passing.

## Done when
`bun test test/hook-start.test.ts --timeout 120000 && bun test test/mutation.test.ts test/borders.test.ts test/no-system-branches.test.ts --timeout 120000`

## Out of scope
Telling a subagent: the agent that starts it heard the rule, and the check after each command reaches it. The words of the skill (SPEC-04-16).

## Open questions
None.
