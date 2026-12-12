# SPEC-05-1: A cause no tool catches is open by judgment

Status: Approved (2026-12-10)
Approval: content psui9VnmU8Sy; rows ../frd/FRD-05-preventions-beyond-commands.md FR-METRICS-05-4=hJ7kG9CZB9yG,FR-METRICS-05-5=MCOHUKdXG0XC,FR-METRICS-05-6=drU-rpHYLUbT,FR-METRICS-05-7=Og39uY7bj1ZP,RULE-2=jTiOVkwDuSe_,RULE-3=mvlFzFP8b-aT,EX-8=L-A9vh1Xh7nF,EX-9=engBOE9Wg6Cb,EX-10=nWzHA8-lBBMM,EX-11=-9X3jrPYBlPR,EX-12=AH-7t7LSr6rt,EX-15=VSR-ZYwXJVPy,DT-1=wqPCBdepCoUt,DT-2=WEJC6fx14o51,DT-3=9INwvU6SyX_j
Rests on: ../frd/FRD-05-preventions-beyond-commands.md
Blocked by: none

## Summary

A Prevention cell `judgment: <reason>` passes the rework check whatever the cause's open findings, keeps them in the log, and status prints one line per such cause: `C-n open by judgment (N findings): <reason>`. `judgment:` with no reason counts as no prevention. It answers REQ-48 LD-1 (D-58) and is the first of three specs.

Last change: 2026-12-10, first draft

One spec is one agent run: at most 80 lines, 3 files and one done command. Too big: split it into another spec, never add context. A spec decides nothing new.

## Rows

| EX-8 | RULE-2 | positive | C-6, step Lead, has 5 open findings and the prevention "judgment: the lead's own text has no source a tool can read" | status runs | it passes and prints "C-6 open by judgment (5 findings): the lead's own text has no source a tool can read" |
| EX-9 | RULE-2 | negative | C-6 has 5 open findings, R-18, R-42, R-67, R-79 and R-97, and the prevention "judgment:" with nothing after it | status runs | it fails with "C-6 (Lead) found 5 times with no prevention: R-18, R-42, R-67, R-79, R-97" |
| EX-10 | RULE-2 | negative | The same findings and the prevention "none" | status runs | it fails with the same line |
| EX-11 | RULE-2 | boundary | C-6 has 1 open finding and a judgment prevention with a reason | status runs | it passes and prints "C-6 open by judgment (1 findings): " followed by the reason |
| EX-12 | RULE-2 | boundary | C-6 has a judgment prevention with a reason and findings dated before and after the day it was written | status runs | it says neither "did not prevent" nor "remove it from the log" for any of them |
| EX-15 | RULE-3 | positive | The project is pinned to format 3, every cause with 2 or more open findings has a judgment prevention with a reason, and no other cause has a prevention | status runs | it passes |
| DT-1 | none, empty, or "judgment:" with no reason | 0 or 1 | Pass |
| DT-2 | none, empty, or "judgment:" with no reason | 2 or more | Fail: repeated with no prevention |
| DT-3 | "judgment:" with a reason | any | Pass, printed as open by judgment |

## Files
| Path | Create or change | Holds |
|---|---|---|
| `scripts/rework.ts` | Change | In `reworkFails` (line 68), a judgment cell with a reason skips the cause; a bare `judgment:` joins the `none` branch. New export `reworkNotes(root): string[]`, the open-by-judgment lines (EX-8 to EX-12, EX-15, DT-1 to DT-3) |
| `scripts/check.ts` | Change | In the `status` branch (line 813, after the `drifted:` loop), print each line of `reworkNotes(root)` with `console.log` (EX-8, EX-11) |
| `test/rework.test.ts` | Change | One test per row above, on the `rework` helper of the file; EX-8 and EX-15 also run `bun scripts/check.ts status <root>` and read its output (all rows) |
| `.changeset/rework-judgment.md` | Create | A minor changeset: a cause no tool catches can be declared open by judgment |

## Reuses
- `scripts/rework.ts` `readQueue`, `reworkFails`: the causes, their findings and the `[format 3]` tag at line 84.
- `test/rework.test.ts` `cause`, `finding`, `queue`, `rework`: the fixtures; `cause("C-6", "Lead", "judgment: why")` builds the row.
- Precedent: SPEC-01-2-repeat-and-prevention.md, which built the `none` branch this widens.

## Tests first
EX-8, EX-9, EX-10, EX-11, EX-12, EX-15, DT-1, DT-2, DT-3, written before the code, without it in view. EX-8, EX-11, EX-12, EX-15 and DT-3 fail before the build because a judgment cell is read as a check name and fails "prevention judgment: ... does not exist", and `reworkNotes` does not exist; EX-9, EX-10, DT-1 and DT-2 pass before and after and hold the old line.

## Build
In `scripts/rework.ts`, add near the top: `const JUDGMENT = /^judgment:\s*(.*)$/i;`. In `reworkFails`, at line 68, compute `const j = JUDGMENT.exec(c.prevention);` and change the test to `if (/^(none|)$/i.test(c.prevention) || (j && !j[1]!.trim()))`; after that block add `if (j) continue;` so a reason skips the cause with no failure. Add:
```ts
export function reworkNotes(root: string): string[] {
  const q = readQueue(root);
  if (!q) return [];
  return q.causes.flatMap((c) => {
    const j = JUDGMENT.exec(c.prevention);
    const n = q.findings.filter((f) => f.cause === c.id).length;
    return j && j[1]!.trim() ? [c.id + " open by judgment (" + n + " findings): " + j[1]!.trim()] : [];
  });
}
```
In `scripts/check.ts`, import `reworkNotes` beside `reworkFails` (line 32) and print its lines after the `drifted:` loop. The notes are not failures and carry no format tag.

## Done when
`bun test test/rework.test.ts`

## Out of scope
Kinds of check rows and ratchets (SPEC-05-2, SPEC-05-3). The rework report's verdicts (FRD-04, not built yet; EX-13 waits for it).

## Open questions
None.
