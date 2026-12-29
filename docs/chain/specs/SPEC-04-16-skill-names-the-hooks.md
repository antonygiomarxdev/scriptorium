# SPEC-04-16: The skill says what each hook does

Status: Approved (2026-12-29)
Approval: content C3OjOf5-Xmf_; rests on ../tp/TP-04-gate-before-code.md IDammMUf_UGC
Rests on: ../tp/TP-04-gate-before-code.md
Blocked by: SPEC-04-15

## Summary
The section of the `scriptorium` skill about the three layers names the check after a shell command and the rule told at the start, and says that they tell and do not prevent. Step B-8 of TP-04.

Last change: 2026-12-24, first draft

## Rows

| B-8 | The skill `scriptorium` says what each hook does | `skills/scriptorium/SKILL.md` | none | B-7 |

## Files
| Path | Create or change | Holds |
|---|---|---|
| `skills/scriptorium/SKILL.md` | Change | The two texts under Build (B-8) |
| `.changeset/skill-names-the-hooks.md` | Create | An empty changeset, the two lines `---` and `---`: the changesets of the hooks already tell it |
| `test/skill-hooks.test.ts` | Create | The cases under Test cases (B-8) |

## Reuses
- `test/review-steps.ts` `skill`: the text of a skill with one kind of line end.
- Precedent: SPEC-18-15-review-in-tp-init-scriptorium.md, a text written word for word in a skill and a test that reads it.

## Tests first
B-8, as the cases below in `test/skill-hooks.test.ts`, written before the text, under the comment `// covers: chain/TP-04/B-8`. The file fails before the build because the skill does not name `hook-shell.ts`.

## Test cases
1. The skill `scriptorium` holds the first text of Build as one line of its own, exactly once, and the second text exactly once.
2. Every file "scripts/hook-*.ts" that "hooks/hooks.json" starts is named in that first line: read the names from the configuration, so that a hook added later fails this test until the skill names it. There are at least five.
3. The skill no longer holds `Before the agent edits code or configuration, a hook refuses the edit unless`.

## Build
1. In `skills/scriptorium/SKILL.md`, the item that starts with `1. **Plugin hooks**` becomes this one line:
```text
1. **Plugin hooks** (`hooks/hooks.json`): when a session starts in a project of format 2 or later, or whose format cannot be read, `scripts/hook-start.ts` tells the agent the rule of the gate; before an edit to code or configuration, `scripts/hook-gate.ts` runs the gate described below; after a shell command, `scripts/hook-shell.ts` runs the gate of the commit check, in the background, on the files that changed while the command ran, and while a command of the session runs in the background it looks again after each later command of the agent and at the end of each turn that no hook held already, up to the first such end with none running; after an edit under `docs/`, `scripts/hook-doc-check.ts` runs that document's check and the docs lint on it; before the agent stops, `scripts/hook-stop.ts` checks the documents changed since HEAD, plus `check.ts status .`. Failures reach the agent with exit 2; if the agent is already continuing because a hook held the turn, `hook-stop.ts` warns and lets it stop.
```
2. In the same file, the sentence `Before the agent edits code or configuration, a hook refuses the edit unless an approved spec names the file, or an accepted request declares it as a short path, and every FRD row the spec quotes has a test (L-12, D-30, FRD-04).` becomes:
```text
The gate refuses a change to code or configuration unless an approved spec names the file, or an accepted request declares it as a short path, and every FRD row the spec quotes has a test (L-12, D-30, FRD-04); in a format 1 project it only warns. The project is that of the file, whatever folder the session is in. An edit with the edit tools is refused before it happens. Code written from the shell is not prevented: the agent is told once the check sees it, nothing is undone, and the agent does what the message says before it goes on. Neither hook sees every way to write a file, so their silence is no permission: the rule holds all the same.
```
3. Nothing else in the file changes. Leave `bun test test/skills-review-tp.test.ts test/skills-review-all.test.ts test/text.test.ts`, `bun scripts/lint-docs.ts .` and `bun run format:check` passing.

## Done when
`bun test test/skill-hooks.test.ts --timeout 120000`

## Out of scope
The other skills: none names a hook of the gate.

## Open questions
None.
