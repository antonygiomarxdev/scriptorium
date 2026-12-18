# SPEC-01-16: The spec size message says to split the spec

Status: Approved (2026-12-18)
Approval: content nIL9wvZGBeNl; rests on ../../requests/REQ-56-spec-size-limit-and-agent-feedback.md 0dqViQNLJsFY
Rests on: ../../requests/REQ-56-spec-size-limit-and-agent-feedback.md
Blocked by: none

## Summary

One run: when a spec is over its 80-line cap, the lint message ends with "split the spec". The cap and every other kind's message stay as they are.

Last change: 2026-12-18, written from REQ-56 (D-65)

One spec is one agent run: at most 80 lines, 3 files and one done command. Too big: split it into another spec, never add context. A spec decides nothing new.

## Rows
Quoted from: ../../requests/REQ-56-spec-size-limit-and-agent-feedback.md
- SC-1: the SPEC cap in `lint-docs` stays at 80 lines (owner: ten lines change little). Its message for a spec says "split the spec", not "shorten the text". Lines and quoted rows per spec are measured and the numbers kept here; a limit on rows is decided later from them.

## Files
| Path | Create or change | Holds |
|---|---|---|
| `scripts/lint-docs.ts` | Change | The over-cap message of a SPEC ends with ", split the spec"; other kinds unchanged (SC-1) |
| `test/lint-docs.test.ts` | Change | A spec of 81 lines gets the message with "split the spec"; an ADR of 81 lines does not (SC-1) |

## Reuses
- `CAPS` and the cap line in `scripts/lint-docs.ts`; the cap test in `test/lint-docs.test.ts` (helpers `reasons`, `has`).
- Precedent: SPEC-01-14-release-bump-passes-the-gate.md, an ops spec resting on a request with ids.

## Tests first
SC-1, in `test/lint-docs.test.ts` before the change: with the helpers `reasons` and `has` used by the cap test, a SPEC of 81 lines has a reason that contains "SPEC is 81 lines, over its cap of 80, split the spec"; an ADR of 81 lines has "ADR is 81 lines, over its cap of 80" and no "split the spec"; a SPEC of 80 lines has no cap reason. The test carries `covers: ops/REQ-56/SC-1`.

## Build
In `scripts/lint-docs.ts`, the line that reports "over its cap of" appends `", split the spec"` when `kind` is `SPEC`. Nothing else changes; the existing cap test still passes because it matches the start of the message.

## Done when
`bun test test/lint-docs.test.ts`

## Out of scope
A limit on quoted rows; the size of other kinds.

## Open questions
None.
