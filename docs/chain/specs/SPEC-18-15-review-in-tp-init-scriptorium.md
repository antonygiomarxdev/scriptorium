# SPEC-18-15: The tp, init and scriptorium skills review a document before the owner is asked

Status: Approved (2026-12-24)
Approval: content TJsoSg6JmfUE; rests on ../tp/TP-18-reviewed-before-approval.md 9u3dxUzxUhXi
Rests on: ../tp/TP-18-reviewed-before-approval.md
Blocked by: SPEC-18-14

## Summary

The skills `tp`, `init` and `scriptorium` tell the agent to run `review-doc`, to close the gaps and to run it again before the owner is asked to approve, with the same text as the skills before them. `init` also sets `reviewModel` right after `install`. First of the two specs of step B-10 of TP-18, which does not fit the cap of one.

Last change: 2026-12-23, first draft

One spec is one agent run: at most 80 lines, 3 files and one done command. Too big: split it into another spec, never add context. A spec decides nothing new.

## Rows
Quoted from: ../frd/FRD-18-reviewed-before-approval.md

| EX-14 | RULE-3 | positive | The text of every skill that runs `approve`, and of the migrate and status skills | the text test reads it | in each one, `review-doc` comes before the owner is asked, with the three steps of FR-CHAIN-18-8 and its step for when `reviewModel` is not set, the accepted request included, the init and adopt skills do that step right after `install`, and the spec, adopt and status skills say to add "Stays green: <reason>" to each kind of spec that FR-CHAIN-18-11 names |

## Files
| Path | Create or change | Holds |
|---|---|---|
| `skills/tp/SKILL.md` | Change | BLOCK (EX-14) |
| `skills/init/SKILL.md` | Change | INSTALL, BLOCK and a text of its own (EX-14) |
| `skills/scriptorium/SKILL.md` | Change | BLOCK and a text of its own (EX-14) |
| `test/skills-review-tp.test.ts` | Create | The cases under Test cases (EX-14) |

The changeset is not in the table, which is at its cap, and is still added: `.changeset/skills-review-tp.md`, a patch: the tp, init and scriptorium skills have a fresh reader review a document before the owner is asked to approve it, and init asks for the model that reviews.

## Reuses
- `test/text.test.ts` `missing`: the check in order that the helper repeats; the helper itself is described under Build, since it is not in the repository when this is written.
- Precedent: SPEC-02-9-fix-skill-diagnosis.md, the steps of a skill checked in order by a text test.

## Tests first
EX-14, as the cases below in `test/skills-review-tp.test.ts`, written before the skills are changed, each under the comment `// covers: chain/FRD-18/EX-14`.

## Test cases
ASK is the text that must come after the review: "Run the checks, show the owner the output" in `tp` and `init`, "Nothing advances with an open question." in `scriptorium`.
1. For the three, `missing(name, skill(name), [...STEPS, ASK])` is `[]`.
2. For the three, `block(skill(name))` is not `""` and equals `block(skill("spec"))`.
3. For `init`, `missing` with `[...INSTALL_STEPS, "3. Copy each template"]` is `[]`. The line of `init` that starts, after its spaces, with "Right after `install`, and before" equals the one of `adopt`, both trimmed.
4. `init` and `scriptorium` hold their own texts of Build, word for word, after their block.

## Build
The helper `test/review-steps.ts`, built by SPEC-18-13, exports `STEPS` and `INSTALL_STEPS` (lists of literal texts), `skill(name)` (the text of that skill), `missing(name, text, steps)` (`name + ": " + step` for each step not found after the last one found before it) and `block(text)` (the text BLOCK of a skill, `""` when it has none). Import them; do not change that file.

The texts, word for word, without the lines in square brackets; BLOCK and INSTALL are the same as in `skills/adopt/SKILL.md`:
```text
[BLOCK]
**Review before the owner is asked.** Before you ask the owner to approve a document, a fresh reader that knows nothing of this conversation tries it. This is for PRODUCT, a PRD, an FRD, a UX document, a TP or a spec that passes its checks; a request or an ADR is not reviewed.

1. Run `bun "${CLAUDE_PLUGIN_ROOT}/scripts/check.ts" review-doc <document>`. Allow it 10 minutes, since a shell may stop a command after 2. It exits 0 when it finds no gap. If it says "nothing changed since the last approval", the document needs no review.
2. If it lists gaps, close in the document each one marked MUST. Look for the answer in the documents it rests on, in the code or in another source. Only when none of them settles it, ask the owner, one question at a time, each with your recommendation, and write the answer in the document.
3. Run `review-doc` again, until it exits 0 or prints "reviews in a row list a gap". If it prints that line, stop and tell the owner what it says.

If it says "reviewModel is not set in the project configuration", ask the owner which model reviews the documents, and recommend `claude-sonnet-5-6`. Write the full model id in `.scriptorium/config.json` as `"reviewModel": "<model>"` and keep the other keys. If the edit hook refuses that file, never go around it: write a request (`/scriptorium:request`) with a line of its own that says `Short path: .scriptorium/config.json`, and edit the file once the owner has accepted the request. Then run `review-doc` again.

When you commit the document, commit its review record with it: the file that `review-doc` wrote under `docs/reviews/`.
[INSTALL]
Right after `install`, and before `docs/PRODUCT.md` exists, name the model that reviews the documents; once that file exists, the edit hook refuses changes to `.scriptorium/config.json`. Ask the owner which model, and recommend `claude-sonnet-5-6`. Write its full model id, because a short name opens an older model. If `.scriptorium/config.json` exists and `docs/PRODUCT.md` does not, add the key `"reviewModel": "<model>"` and keep the other keys. If there is no such file, because `install` writes none where `docs/` already exists, create it in one edit as `{ "format": <newest>, "reviewModel": "<model>" }`, where `<newest>` is the number of `NEWEST` in `${CLAUDE_PLUGIN_ROOT}/scripts/format.ts`. If `.scriptorium/config.json` and `docs/PRODUCT.md` both exist already, follow "Review before the owner is asked" below: it changes the file through an accepted request.
```
1. `tp`: BLOCK right under `## Finish`.
2. `init`: INSTALL as a second paragraph of step 2 of the numbered list, so with three spaces before it, after the line that ends with "Commit that folder with the documents." and before "3. Copy each template". BLOCK right under `## Finish`, and after it, as a paragraph: `Ask the questions of a review one at a time; the questions that fill PRODUCT (step 4) still go in batches.`
3. `scriptorium`: under `## Status and approval`, before the paragraph that starts with "Nothing advances with an open question.": BLOCK, and after it, as a paragraph: `Ask the questions of a review one at a time; the Owner questions of "Asking the owner" still go in one message.`

Each text has one blank line before and after it. The two sentences of points 2 and 3 are there because those skills have other questions asked together: leave those rules as they are.

Change no other word of the three skills: the other texts have tests. Do not write that `approve` refuses, which holds only from step B-11. Leave `bun run typecheck` and `bun run format:check` passing.

## Done when
`bun test test/skills-review-tp.test.ts --timeout 120000 && bun test test/text.test.ts test/install.test.ts --timeout 120000`

## Out of scope
The `migrate` skill and the test that finds every skill that runs `approve` (SPEC-18-16). The `Stays green:` line, which only `spec`, `adopt` and `status` explain.

## Open questions
None.
