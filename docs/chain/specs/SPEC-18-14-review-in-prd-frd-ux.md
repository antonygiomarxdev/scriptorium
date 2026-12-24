# SPEC-18-14: The prd, frd and ux skills review a document before the owner is asked

Status: Approved (2026-12-24)
Approval: content yv_uJGjdhWOr; rests on ../tp/TP-18-reviewed-before-approval.md 9u3dxUzxUhXi
Rests on: ../tp/TP-18-reviewed-before-approval.md
Blocked by: SPEC-18-13

## Summary

The skills `prd`, `frd` and `ux` tell the agent to run `review-doc`, to close the gaps and to run it again before the owner is asked to approve, with the same text that SPEC-18-13 gave to `spec`, `adopt` and `status`. A test shows that a skill without the step fails by name. Step B-9 of TP-18.

Last change: 2026-12-23, first draft

One spec is one agent run: at most 80 lines, 3 files and one done command. Too big: split it into another spec, never add context. A spec decides nothing new.

## Rows
Quoted from: ../frd/FRD-18-reviewed-before-approval.md

| EX-14 | RULE-3 | positive | The text of every skill that runs `approve`, and of the migrate and status skills | the text test reads it | in each one, `review-doc` comes before the owner is asked, with the three steps of FR-CHAIN-18-8 and its step for when `reviewModel` is not set, the accepted request included, the init and adopt skills do that step right after `install`, and the spec, adopt and status skills say to add "Stays green: <reason>" to each kind of spec that FR-CHAIN-18-11 names |
| EX-15 | RULE-3 | negative | A copy of the frd skill with `review-doc` taken out | the text test reads it | it fails and names the frd skill |

## Files
| Path | Create or change | Holds |
|---|---|---|
| `skills/prd/SKILL.md` | Change | BLOCK (EX-14) |
| `skills/frd/SKILL.md` | Change | BLOCK (EX-14, EX-15) |
| `skills/ux/SKILL.md` | Change | BLOCK (EX-14) |
| `test/skills-review-prd.test.ts` | Create | The cases under Test cases (EX-14, EX-15) |

The changeset is not in the table, which is at its cap, and is still added: `.changeset/skills-review-prd.md`, a patch: the prd, frd and ux skills have a fresh reader review a document before the owner is asked to approve it.

## Reuses
- `test/text.test.ts` `missing`: the check in order that the helper repeats; the helper itself is described under Build, since it is not in the repository when this is written.
- Precedent: SPEC-02-9-fix-skill-diagnosis.md, the steps of a skill checked in order by a text test.

## Tests first
EX-14, EX-15, as the cases below in `test/skills-review-prd.test.ts`, written before the skills are changed, tagged `// covers: chain/FRD-18/EX-14` and `// covers: chain/FRD-18/EX-15`.

## Test cases
ASK is "Run the checks, show the owner the output", the text that must come after the review.
1. EX-14: for `prd`, `frd` and `ux`, `missing(name, skill(name), [...STEPS, ASK])` is `[]`.
2. EX-14: for the three, `block(skill(name))` is not `""` and equals `block(skill("spec"))`.
3. EX-14: in each, `text.indexOf("## Finish")` is found, is before the start of the block, and the block is before ASK.
4. EX-15: a copy of the frd skill after `replaceAll("review-doc", "")`: `missing("frd", copy, [...STEPS, ASK])` is exactly these two, in this order: `frd: check.ts" review-doc <document>` and ``frd: Run `review-doc` again, until it exits 0``. Write both as literals.
5. EX-15: `block` of the frd skill is not `""`, asserted first, or the case passes before the work. In a copy without it, `text.replace(block(text), () => "")`, `missing`, as in case 4, gives the 10 steps, each after `frd: `, and not ASK.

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
In each of the three skills put BLOCK right under `## Finish`, before the paragraph that starts with "Run the checks, show the owner the output", with one blank line before and after it. The sections before it, such as "Open questions block approval", stay as they are: a question the writer already has is still asked as they say.

Change no other word of the three skills: the other texts have tests. Do not write that `approve` refuses, which holds only from step B-11. Leave `bun run typecheck` and `bun run format:check` passing.

## Done when
`bun test test/skills-review-prd.test.ts --timeout 120000 && bun test test/text.test.ts test/install.test.ts --timeout 120000`

## Out of scope
The skills `spec`, `adopt` and `status` (SPEC-18-13), `tp`, `init` and `scriptorium` (SPEC-18-15), and `migrate` (SPEC-18-16). The `Stays green:` line, which only `spec`, `adopt` and `status` explain.

## Open questions
None.
