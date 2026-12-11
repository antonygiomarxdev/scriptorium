# SPEC-16-2: The continuous-integration workflow runs the format check

Status: Approved (2026-12-10)
Approval: content nOnOBYHhy3_0; rows ../frd/FRD-16-rules-wait-for-own-format.md FR-CHAIN-16-4=kmkqKWy1uo9U,RULE-2=M80-iw1CqLuT,EX-7=uM3_StGdfHBi,EX-8=GEpgeMBEylmD
Rests on: ../frd/FRD-16-rules-wait-for-own-format.md
Blocked by: SPEC-16-1

## Summary

The `changes` job of the continuous-integration workflow runs `bun scripts/format-wait.ts .` on every pull request and push to the default branch, before a merge can release, and a text test holds the step there. It answers REQ-48 LD-3 (D-58), after SPEC-16-1.

Last change: 2026-12-10, first draft

One spec is one agent run: at most 80 lines, 3 files and one done command. Too big: split it into another spec, never add context. A spec decides nothing new.

## Rows

| EX-7 | RULE-2 | positive | The text of the continuous-integration workflow | the text test reads it | it runs the check on every change to the default branch |
| EX-8 | RULE-2 | negative | A copy of the workflow text with the step taken out | the text test reads it | it fails and names the missing step |

## Files
| Path | Create or change | Holds |
|---|---|---|
| `.github/workflows/ci.yml` | Change | In the `changes` job, after the step with `id: diff`, a step `name: A new format's rules wait for this repository's pin (FRD-16)` that runs `bun scripts/format-wait.ts .` (EX-7) |
| `test/text.test.ts` | Change | A function `formatWaitStep(text): string[]` returning the missing parts, and the EX-7 and EX-8 tests (EX-7, EX-8) |
| `.changeset/ci-format-wait.md` | Create | A patch changeset: CI runs the format check |

## Reuses
- `test/text.test.ts` `read`: reads a file of the repository.
- `.github/workflows/ci.yml` job `changes`: it already checks out with `fetch-depth: 0`, so the release tags are present, and sets up bun; it runs on `pull_request` and on `push` to `main`.
- Precedent: SPEC-02-10-invariant-pass.md, a text test that holds a section in place.

## Tests first
EX-7, EX-8, written before the code, without it in view. EX-7 fails before the build because the workflow has no such step; EX-8 passes before and after and holds the failure message.

## Build
`formatWaitStep(text)` returns `[]` when the text holds the line `run: bun scripts/format-wait.ts .` inside the `changes:` job (the slice from `\n  changes:` to the next `\n  ` job key), else `["the changes job has no step running bun scripts/format-wait.ts"]`. EX-7: `expect(formatWaitStep(read(".github/workflows/ci.yml"))).toEqual([])`. EX-8: the same text with that line removed gives the one message. In `ci.yml`, add after the `diff` step:
```yaml
      - name: A new format's rules wait for this repository's pin (FRD-16)
        run: bun scripts/format-wait.ts .
```

## Done when
`bun test test/text.test.ts`

## Out of scope
The check itself (SPEC-16-1). The version workflow, which releases after this one passes.

## Open questions
None.
