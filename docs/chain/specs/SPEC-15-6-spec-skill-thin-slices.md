# SPEC-15-6: The spec skill and template ask for thin slices and a Blocked by line

Status: Approved (2026-12-07)
Approval: content oWSg9jZsjOcj; rows ../frd/FRD-15-spec-blockers.md FR-CHAIN-15-8=2zrDZk8bDYOJ,RULE-5=d8hK9dBOgN2L,EX-21=xtc9H-ARwWmp,EX-22=A0R35px-w_eC,EX-23=a3-YBHOP9z03
Rests on: ../frd/FRD-15-spec-blockers.md
Blocked by: none

## Summary

The spec skill says a spec is a thin vertical slice that can be shown alone and fits one fresh context, and that a refactor which makes the change easy is a spec of its own and comes first. The spec template holds the `Blocked by:` line. A text test holds both. It answers REQ-43 LD-1, LD-3 and D-57 (5).

Last change: 2026-12-07, first draft

One spec is one agent run: at most 80 lines, 3 files and one done command. Too big: split it into another spec, never add context. A spec decides nothing new.

## Rows

| EX-21 | RULE-5 | positive | The text of the spec skill | the text test reads it | it says a spec is a thin vertical slice, shown alone, fitting one fresh context, and that a refactor comes first as a spec of its own |
| EX-22 | RULE-5 | positive | The text of the spec template | the text test reads it | it holds the "Blocked by:" line |
| EX-23 | RULE-5 | negative | A copy of the spec skill text with the refactor-first sentence taken out | the text test reads it | it fails and names the missing sentence |

## Files
| Path | Create or change | Holds |
|---|---|---|
| `skills/spec/SKILL.md` | Change | In the Split section: thin vertical slice, shown alone, one fresh context; a refactor that makes the change easy is a spec of its own and comes first; each spec names what it is blocked by (EX-21, EX-23) |
| `templates/SPEC.md` | Change | A header line `Blocked by: none | SPEC-NN-k, ...` under `Fix of:` (EX-22) |
| `test/text.test.ts` | Change | The EX-21, EX-22 and EX-23 tests; EX-23 checks a copy of the skill text without the sentence (EX-21, EX-22, EX-23) |
| `.changeset/spec-skill-thin-slices.md` | Create | A minor changeset: the spec skill asks for thin vertical slices and a Blocked by line |

## Reuses
- `test/text.test.ts` `read`: the helper that reads a skill, and the pattern of EX-48 of FRD-02 for a text copy with a sentence taken out.
- `skills/spec/SKILL.md` section 2, Split: the list of what one run builds; the new sentences go there.
- Precedent: SPEC-02-10-invariant-pass.md, the same kind of skill text and test.

## Tests first
EX-21, EX-22, EX-23, written before the code, without it in view. EX-21 and EX-22 fail before the build because neither text says it; EX-23 fails before because the skill has no sentence to take out.

## Build
In `skills/spec/SKILL.md` Split: add "A spec is a thin vertical slice: it can be shown alone, and it fits one fresh context." and "A refactor that makes the change easy is a spec of its own and comes first." plus one sentence on the `Blocked by:` line: `none` or the earlier specs of the folder that must be built first. In `templates/SPEC.md`, the line under `Fix of:`.

## Done when
`bun test test/text.test.ts`

## Out of scope
The check of the line (SPEC-15-2, SPEC-15-3). Writing the line into the existing specs.

## Open questions
None.
