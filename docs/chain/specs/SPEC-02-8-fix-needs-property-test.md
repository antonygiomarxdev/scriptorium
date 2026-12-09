# SPEC-02-8: A built fix spec needs a property test

Status: Approved (2026-12-04)
Approval: content EPQrFx30zA1Y; rests on ../frd/FRD-02-small-specs-states.md eyo8mK3md94c
Rests on: ../frd/FRD-02-small-specs-states.md
Blocked by: none

## Summary

The trace scan reads a `// property: <id>` tag beside the `covers` tag and fails an approved, built spec that has a `Fix of:` line unless a test tags one of its rows with it. The failure is tagged format 6, so a lower pin sees a warning. It answers REQ-38 LD-1 (D-43, D-51); the skill text is SPEC-02-9.

Last change: 2026-12-04, first draft

One spec is one agent run: at most 80 lines, 3 files and one done command. Too big: split it into another spec, never add context. A spec decides nothing new.

## Rows

| EX-39 | RULE-10 | negative | An approved spec says "Fix of: REQ-7", quotes EX-1, and the one test that tags EX-1 carries a covers tag only | the trace scan runs | it fails naming the spec and "no property test" |
| EX-40 | RULE-10 | positive | The same spec, and a test also tags EX-1 with a property tag | the trace scan runs | it passes |
| EX-41 | RULE-10 | boundary | The same as EX-39, and the spec has no "Fix of:" line | the trace scan runs | it passes: a spec not marked as a fix is not held to the rule |
| EX-42 | RULE-10 | boundary | The same as EX-39, and the spec quotes EX-2 as well and no test tags EX-2 | the trace scan runs | the fix rule reports nothing, because the spec is not built, and the pending rules decide |
| EX-43 | RULE-10 | boundary | The same as EX-39, and the project is pinned to a format before 6 | the trace scan runs | it passes and prints the failure as a warning |

## Files
| Path | Create or change | Holds |
|---|---|---|
| `scripts/trace.ts` | Change | A `PROPERTY` tag read next to `TAG`; `quotingSpecs` marking a spec that has a `Fix of:` line; in `traceFails`, the failure `[format 6] ... no property test` for a built fix spec with no property tag on its rows (EX-39, EX-40, EX-41, EX-42, EX-43) |
| `templates/SPEC.md` | Change | An optional `Fix of: <request>` line under `Rests on:`, with a one-line comment (EX-39) |
| `test/trace.test.ts` | Change | The EX-39 to EX-43 tests (EX-39, EX-40, EX-41, EX-42, EX-43) |

## Reuses
- `scripts/trace.ts` `scanTags`, `quotingSpecs`, `traceFails`: the tag scan, the specs that quote rows, and the place where the built state is already computed (D-42).
- `scripts/format.ts` `gate`: tags the failure `[format 6]` so a lower pin sees a warning (EX-43).
- `test/trace.test.ts` `run`: the fixture helper of the existing pending tests.
- Precedent: SPEC-01-2-untagged-fails-once-built.md, the same kind of rule in the same function.

## Tests first
EX-39, EX-40, EX-41, EX-42, EX-43, written before the code, without it in view. EX-39 fails before the build because the scan passes.

## Build
`PROPERTY` is `TAG` with `property:` in place of `covers:`; `scanTags` also returns property tags, kept apart from covers tags so a property tag never counts as coverage. A spec is a fix when its text has a line `Fix of: <request>`. For an approved, non-superseded fix spec that is built (every row it quotes has a covers tag in the scanned tests), when none of its rows has a property tag, add `[format 6] <spec>: no property test`. Property tests are a seeded `bun:test` loop, with no new dependency and no shrinking (D-51).

## Done when
`bun test test/trace.test.ts`

## Out of scope
Existing fix specs: none has the line, so none is held to the rule (D-51). The skill text that tells an agent to write the test (SPEC-02-9). The format number bump in `scripts/format.ts`: format 6 is pending and carries this (D-40, D-51).

## Open questions
None.
