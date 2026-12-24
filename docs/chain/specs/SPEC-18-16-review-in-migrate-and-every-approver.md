# SPEC-18-16: The migrate skill reviews a document, and a test finds every skill that approves

Status: Approved (2026-12-24)
Approval: content JZkWn9n3DSO_; rests on ../tp/TP-18-reviewed-before-approval.md 9u3dxUzxUhXi
Rests on: ../tp/TP-18-reviewed-before-approval.md
Blocked by: SPEC-18-15

## Summary

The skill `migrate` tells the agent to run `review-doc`, to close the gaps and to run it again before a document goes back to the owner. A test finds by itself every skill that runs `approve`, so a new one without the review fails, and names `migrate` and `status`, which run none. Second of the two specs of step B-10 of TP-18; after it EX-14 holds in full.

Last change: 2026-12-23, first draft

One spec is one agent run: at most 80 lines, 3 files and one done command. Too big: split it into another spec, never add context. A spec decides nothing new.

## Rows
Quoted from: ../frd/FRD-18-reviewed-before-approval.md

| EX-14 | RULE-3 | positive | The text of every skill that runs `approve`, and of the migrate and status skills | the text test reads it | in each one, `review-doc` comes before the owner is asked, with the three steps of FR-CHAIN-18-8 and its step for when `reviewModel` is not set, the accepted request included, the init and adopt skills do that step right after `install`, and the spec, adopt and status skills say to add "Stays green: <reason>" to each kind of spec that FR-CHAIN-18-11 names |

## Files
| Path | Create or change | Holds |
|---|---|---|
| `skills/migrate/SKILL.md` | Change | BLOCK and a text of its own (EX-14) |
| `.changeset/skills-review-migrate.md` | Create | A patch: the migrate skill has a fresh reader review a document before it goes back to the owner |
| `test/skills-review-all.test.ts` | Create | The cases under Test cases (EX-14) |

## Reuses
- `test/text.test.ts` `missing`: the check in order that the helper repeats; the helper itself is described under Build, since it is not in the repository when this is written.
- Precedent: SPEC-02-9-fix-skill-diagnosis.md, the steps of a skill checked in order by a text test.

## Tests first
EX-14, as the cases below in `test/skills-review-all.test.ts`, written before the skill is changed, each under the comment `// covers: chain/FRD-18/EX-14`.

## Test cases
APPROVES is `/((check|drift|cli)\.ts"?|\bscriptorium) approve\b/`, a command that approves. `approvers(texts: Record<string, string>): string[]`, a function of the test file, gives the sorted names whose text matches it. TEXTS holds, for each folder of `skills/` that has a `SKILL.md`, its name and `skill(name)`.
1. `approvers(TEXTS)` contains each of `adopt`, `frd`, `init`, `prd`, `scriptorium`, `spec`, `tp` and `ux`. Do not ask for exactly these: a new skill may join them.
2. For each name of `approvers(TEXTS)`, `missing(name, TEXTS[name], [...STEPS, " approve <"])` is `[]`: the command that approves comes after the review.
3. `missing("migrate", skill("migrate"), [...STEPS, "1. **See what changes.**"])` and `missing("status", skill("status"), [...STEPS, "Show the table."])` are `[]`.
4. For each name of case 2 and for `migrate` and `status`, `block(TEXTS[name])` is not `""` and equals `block(TEXTS.spec)`. The migrate skill holds its own text of Build, word for word.
5. A made-up skill: `approvers({ ...TEXTS, zeta: 'Run `bun "x/check.ts" approve <document>`.' })` contains `zeta`, as it does with the text ``Run `scriptorium approve <document>`.``, and `missing` with the first of these texts, as in case 2, gives the 10 steps, each after `zeta: `. `approvers({ a: "the owner approves it", b: 'bun "x/check.ts" review-doc <document>' })` is `[]`.

## Build
The helper `test/review-steps.ts`, built by SPEC-18-13, exports `STEPS` and `INSTALL_STEPS` (lists of literal texts), `skill(name)` (the text of that skill), `missing(name, text, steps)` (`name + ": " + step` for each step not found after the last one found before it) and `block(text)` (the text BLOCK of a skill, `""` when it has none). Import them; do not change that file.

BLOCK, word for word, the same bytes as in `skills/spec/SKILL.md`:
```text
**Review before the owner is asked.** Before you ask the owner to approve a document, a fresh reader that knows nothing of this conversation tries it. This is for PRODUCT, a PRD, an FRD, a UX document, a TP or a spec that passes its checks; a request or an ADR is not reviewed.

1. Run `bun "${CLAUDE_PLUGIN_ROOT}/scripts/check.ts" review-doc <document>`. Allow it 10 minutes, since a shell may stop a command after 2. It exits 0 when it finds no gap. If it says "nothing changed since the last approval", the document needs no review.
2. If it lists gaps, close in the document each one marked MUST. Look for the answer in the documents it rests on, in the code or in another source. Only when none of them settles it, ask the owner, one question at a time, each with your recommendation, and write the answer in the document.
3. Run `review-doc` again, until it exits 0 or prints "reviews in a row list a gap". If it prints that line, stop and tell the owner what it says.

If it says "reviewModel is not set in the project configuration", ask the owner which model reviews the documents, and recommend `claude-sonnet-5-6`. Write the full model id in `.scriptorium/config.json` as `"reviewModel": "<model>"` and keep the other keys. If the edit hook refuses that file, never go around it: write a request (`/scriptorium:request`) with a line of its own that says `Short path: .scriptorium/config.json`, and edit the file once the owner has accepted the request. Then run `review-doc` again.

When you commit the document, commit its review record with it: the file that `review-doc` wrote under `docs/reviews/`.
```
In `skills/migrate/SKILL.md` put BLOCK after the paragraph that starts with "A project pins the format of its rules" and before the list item `1. **See what changes.**`, with one blank line before and after it. After it, as a paragraph, the text of its own:
```text
Here this is for each document that the steps below change or create and that goes to the owner, such as the small specs that replace a large one.
```
That paragraph also keeps the list of BLOCK apart from the list of the skill, which would otherwise be read as one.

Change no other word of the skill: the other texts have tests. Do not write that `approve` refuses, which holds only from step B-11. Leave `bun run typecheck` and `bun run format:check` passing. If case 2 or 4 fails for a skill of an earlier spec, that skill lost its text: say so in your report and do not change it or the test.

## Done when
`bun test test/skills-review-all.test.ts --timeout 120000 && bun test test/text.test.ts test/install.test.ts --timeout 120000`

## Out of scope
The other nine skills (SPEC-18-13 to SPEC-18-15). The refusals of `approve` (step B-11).

## Open questions
None.
