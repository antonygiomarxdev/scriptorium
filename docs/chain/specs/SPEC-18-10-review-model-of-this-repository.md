# SPEC-18-10: This repository names the model that reviews its documents

Status: Approved (2026-12-24)
Approval: content qSS4zfS0ZjgF; rests on ../tp/TP-18-reviewed-before-approval.md 9u3dxUzxUhXi
Rests on: ../tp/TP-18-reviewed-before-approval.md
Blocked by: SPEC-18-9

## Summary

`.scriptorium/config.json` gets the key `reviewModel`, so that `check.ts review-doc` works on the documents of this repository. Then the lead, not the builder, runs one real review and shows its record to the owner. Step B-7 of TP-18.

Last change: 2026-12-23, first draft

One spec is one agent run: at most 80 lines, 3 files and one done command. Too big: split it into another spec, never add context. A spec decides nothing new.

## Rows

| B-7 | This repository names its `reviewModel`, and one real review was run by hand and shown to the owner (QC-1) | `.scriptorium/config.json` | none | B-6 |

## Files
| Path | Create or change | Holds |
|---|---|---|
| `.scriptorium/config.json` | Change | The key `reviewModel` with the value `claude-sonnet-5-6` (B-7) |
| `.changeset/own-review-model.md` | Create | An empty changeset, the two lines `---` and `---`: nobody who uses Scriptorium notices this step |
| `test/own-review-model.test.ts` | Create | The case under Tests first (B-7) |

## Reuses
- `scripts/format.ts` `readFormat`: the test reads the format with it, to prove that the other key was kept.
- Precedent: SPEC-01-10-pin-to-format-3.md, which changed the same file.
- Built by SPEC-18-6 in scripts/format.ts: `reviewModel(root)`, the value of the key or `undefined`.

## Tests first
B-7, one test in `test/own-review-model.test.ts`, written before the change, under the comment `// covers: chain/TP-18/B-7`. With the root of this repository, `join(import.meta.dir, "..")`, `reviewModel` gives `claude-sonnet-5-6`, and `readFormat` gives a number of 5 or more. It fails before the change because `reviewModel` gives `undefined`.

## Build
1. Add `"reviewModel": "claude-sonnet-5-6"` after `format` in `.scriptorium/config.json`. Keep `format` as it is; the pin never goes down. Write the full model id: a short name opens an older model.
2. Do not run `check.ts review-doc`: it starts a paid reader, which is the lead's step below. No test may start it either.

Leave `bun run format:check` passing.

## The lead's step, after the build
The done command cannot prove this half of B-7, so the step is finished only when it is done too.

1. Run `bun scripts/check.ts review-doc <document>` by hand on the first spec of step B-11, written first if it does not exist yet, allowing it 10 minutes.
2. Show the owner the record it wrote under `docs/reviews/`: the model, the date, the answer, and no path of the home folder in it (QC-1, QC-6).
3. Commit the record with the document. It needs no changeset. When there was no result, no record is written: the line after "the reader gave no result", when there is one, says why, such as a missing login or an older Claude Code without `--restricted`.

## Done when
`bun test test/own-review-model.test.ts --timeout 120000 && bun test test/format.test.ts --timeout 120000`

## Out of scope
What the skills say about `reviewModel` (steps B-8 to B-10), and the refusals of `approve` (step B-11).

## Open questions
None.
