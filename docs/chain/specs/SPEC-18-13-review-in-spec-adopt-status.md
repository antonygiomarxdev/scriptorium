# SPEC-18-13: The spec, adopt and status skills review a document before the owner is asked

Status: Approved (2026-12-24)
Approval: content bI7cVqx3OJQi; rests on ../tp/TP-18-reviewed-before-approval.md 9u3dxUzxUhXi
Rests on: ../tp/TP-18-reviewed-before-approval.md
Blocked by: SPEC-18-9

## Summary
The skills `spec`, `adopt` and `status` tell the agent to run `review-doc`, to close the gaps and to run it again before the owner is asked to approve, and which specs need a `Stays green:` line. `adopt` also sets `reviewModel` right after `install`. A test helper names the step that a skill lacks; the next three specs use it. Step B-8 of TP-18.

Last change: 2026-12-24, `adopt` sets the cutoff of the old ADRs in the same edit as the model; before that 2026-12-23, first draft

## Rows
Quoted from: ../frd/FRD-18-reviewed-before-approval.md

| EX-14 | RULE-3 | positive | The text of every skill that runs `approve`, and of the migrate and status skills | the text test reads it | in each one, `review-doc` comes before the owner is asked, with the three steps of FR-CHAIN-18-8 and its step for when `reviewModel` is not set, the accepted request included, the init and adopt skills do that step right after `install`, and the spec, adopt and status skills say to add "Stays green: <reason>" to each kind of spec that FR-CHAIN-18-11 names |

## Files
| Path | Create or change | Holds |
|---|---|---|
| `skills/spec/SKILL.md` | Change | BLOCK, GREEN and a text of its own (EX-14) |
| `skills/adopt/SKILL.md` | Change | INSTALL, BLOCK, GREEN and a text of its own (EX-14) |
| `skills/status/SKILL.md` | Change | BLOCK, GREEN and a text of its own (EX-14) |
| `test/review-steps.ts` | Create | The helper under Build, used by the tests of this spec and the next three |
| `test/skills-review-spec.test.ts` | Create | The cases under Test cases (EX-14) |

The changeset is not in the table, which is at its cap, and is still added: `.changeset/skills-review-spec.md`, a patch: the spec, adopt and status skills have a fresh reader review a document before the owner is asked to approve it.

## Reuses
- `test/text.test.ts` `missing`: names each step not found after the one before it; the helper repeats it with literal texts, since a test file exports nothing.
- Precedent: SPEC-02-9-fix-skill-diagnosis.md, the steps of a skill checked in order by a text test.

## Tests first
EX-14, as the cases below in `test/skills-review-spec.test.ts`, written before the skills are changed, each under the comment `// covers: chain/FRD-18/EX-14`.

## Test cases
ASK is the text that must come after the review: "A Q-n blocks approval" in spec, "Ask the owner which ones were already approved" in adopt, "Show the table." in status.
1. For each of the three, `missing(name, skill(name), [...STEPS, ASK])` and `missing(name, skill(name), GREEN_KINDS)` are `[]`. For adopt, `missing` with `[...INSTALL_STEPS, "The target layout"]` is `[]`.
2. `block` gives the same text for the three skills, of 9 lines. Each skill holds its own text of Build, word for word, and adopt also holds ADRS, after INSTALL and before "The target layout".
3. For each literal of STEPS and of GREEN_KINDS, take it out of the spec skill with `replaceAll(literal, "")`: `missing("spec", copy, <that list>)` is exactly `["spec: " + literal]`. The same for INSTALL_STEPS in the adopt skill.
4. A copy of the status skill with "Show the table." taken out and put at the top: `missing`, as in case 1, is `["status: Show the table."]`. `missing("x", "", GREEN_KINDS)` is the 5 literals, each after `x: `.

## Build
```ts
export const STEPS = ['check.ts" review-doc <document>', "close in the document each one marked MUST", "in the documents it rests on, in the code or in another source", "ask the owner, one question at a time, each with your recommendation", "Run `review-doc` again, until it exits 0", "stop and tell the owner what it says", "which model reviews the documents, and recommend `claude-sonnet-5-6`", 'as `"reviewModel": "<model>"` and keep the other keys', "Short path: .scriptorium/config.json", "commit its review record with it"];
export const GREEN_KINDS = ["Stays green: <reason>", "a refactor;", "an operations spec;", "a spec whose work existed before its first recorded approval;", "a spec whose work is done and that quotes a row no test tags"];
export const INSTALL_STEPS = ['cli.ts" install', "Right after `install`, and before `docs/PRODUCT.md` exists", "because a short name opens an older model", '{ "format": <newest>, "reviewModel": "<model>" }'];
export const skill = (name: string): string; // the text of skills/<name>/SKILL.md, found from import.meta.dir, "\r\n" read as "\n"
export function missing(name: string, text: string, steps: string[]): string[]; // name + ": " + each step not found after the last one found before it
export function block(text: string): string; // from "**Review before the owner is asked.**" to the end of the line that starts with "When you commit the document,"; "" when either is not there
```
The texts, word for word, without the lines in square brackets. BLOCK is the same in every skill that has it, and GREEN in these three:
```text
[BLOCK]
**Review before the owner is asked.** Before you ask the owner to approve a document, a fresh reader that knows nothing of this conversation tries it. This is for PRODUCT, a PRD, an FRD, a UX document, a TP or a spec that passes its checks; a request or an ADR is not reviewed.

1. Run `bun "${CLAUDE_PLUGIN_ROOT}/scripts/check.ts" review-doc <document>`. Allow it 10 minutes, since a shell may stop a command after 2. It exits 0 when it finds no gap. If it says "nothing changed since the last approval", the document needs no review.
2. If it lists gaps, close in the document each one marked MUST. Look for the answer in the documents it rests on, in the code or in another source. Only when none of them settles it, ask the owner, one question at a time, each with your recommendation, and write the answer in the document.
3. Run `review-doc` again, until it exits 0 or prints "reviews in a row list a gap". If it prints that line, stop and tell the owner what it says.

If it says "reviewModel is not set in the project configuration", ask the owner which model reviews the documents, and recommend `claude-sonnet-5-6`. Write the full model id in `.scriptorium/config.json` as `"reviewModel": "<model>"` and keep the other keys. If the edit hook refuses that file, never go around it: write a request (`/scriptorium:request`) with a line of its own that says `Short path: .scriptorium/config.json`, and edit the file once the owner has accepted the request. Then run `review-doc` again.

When you commit the document, commit its review record with it: the file that `review-doc` wrote under `docs/reviews/`.
[GREEN]
`review-doc` also runs the done command of a spec that is not built yet, and exits 1 with "the done command already passes" when it does. Some specs may pass before the work. Before its review, give each of these the line `Stays green: <reason>`, above its first `## ` heading: a refactor; an operations spec; a spec whose work existed before its first recorded approval; a spec whose work is done and that quotes a row no test tags, such as a waived one. Any other spec needs a done command that fails until the work is done.
[INSTALL]
Right after `install`, and before `docs/PRODUCT.md` exists, name the model that reviews the documents; once that file exists, the edit hook refuses changes to `.scriptorium/config.json`. Ask the owner which model, and recommend `claude-sonnet-5-6`. Write its full model id, because a short name opens an older model. If `.scriptorium/config.json` exists and `docs/PRODUCT.md` does not, add the key `"reviewModel": "<model>"` and keep the other keys. If there is no such file, because `install` writes none where `docs/` already exists, create it in one edit as `{ "format": <newest>, "reviewModel": "<model>" }`, where `<newest>` is the number of `NEWEST` in `${CLAUDE_PLUGIN_ROOT}/scripts/format.ts`. If `.scriptorium/config.json` and `docs/PRODUCT.md` both exist already, follow "Review before the owner is asked" below: it changes the file through an accepted request.
```
Change no other word of the three skills: their other texts have tests. Do not write that `approve` refuses, which holds only from step B-11. Add no `Stays green:` line to `templates/SPEC.md`: one left there by accident would exempt a spec. Leave `bun run typecheck` and `bun run format:check` passing. In `adopt` put INSTALL, and after it the paragraph ADRS, before the line that starts with "The target layout"; ADRS is: If the project already has ADRs, set their cutoff in that same edit, with the key and the number that section 2 gives: after `docs/PRODUCT.md` exists, the edit hook refuses a second edit. Each skill gets BLOCK, GREEN and its own text, in that order, with one blank line before and after each. Its own text is the rest of its line here, after the colon:
- `spec`, right under `## Open questions, approval`: A gap that needs a new decision is closed first in the document that takes it, the TP or an ADR, as "A spec decides nothing new" says; then correct the spec.
- `adopt`, right under `## 6. Status lines`: Review every migrated document this way, parents first, before you ask which ones were approved; one approved in the old process is reviewed too. Where a document and the code disagree, the code does not settle which is right: that gap is a question for the owner, as section 3 says.
- `status`, before the paragraph that starts with "Show the table.": This is for a draft you are about to send to the owner, for a document that a `drifted:` line calls "edited after approval", and for an approved one with no Approval record, before it goes to the owner. Closing the gaps that the review lists is not the fix that the text below leaves to the owner.

## Done when
`bun test test/skills-review-spec.test.ts --timeout 120000 && bun test test/text.test.ts test/install.test.ts --timeout 120000`

## Out of scope
The other seven skills (SPEC-18-14 to SPEC-18-16): this row holds in full only after SPEC-18-16. The command `review-doc` (step B-6) and the refusals of `approve` (step B-11).

## Open questions
None.
