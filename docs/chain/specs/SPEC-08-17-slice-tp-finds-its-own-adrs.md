# SPEC-08-17: A slice TP finds the ADRs of its own slice first

Status: Draft
Rests on: ../frd/FRD-08-adopted-documents-as-they-are.md
Fix of: REQ-73
Blocked by: none

## Summary

One run: status and the TP check in `scripts/check.ts` find the ADR a slice TP cites in the slice's own adr folder first, then in docs/adr/, and read the file they find.

Last change: 2027-01-02, first draft

One spec is one agent run: at most 80 lines, 3 files and one done command. Too big: split it into another spec, never add context. A spec decides nothing new.

## Rows
| FR-CHAIN-08-1 | WHEN | WHEN a document cites ADR-NNNN, the checks shall find its file as ADR-NNNN-name.md or NNNN-name.md in the ADR folder. |
| EX-40 | RULE-1 | positive | The approved docs/knowledge/tp/TP-01-a.md says "ADR: ADR-014", docs/knowledge/adr/ADR-014-x.md is Accepted and docs/adr/ holds no ADR-014 | status runs under format 5 and the TP check runs with docs/adr | neither reports a failure |
| EX-41 | RULE-1 | positive | The approved docs/knowledge/tp/TP-01-a.md says "ADR: ADR-014", docs/adr/ADR-014-y.md is Accepted and docs/knowledge/ holds no ADR-014 | status runs under format 5 and the TP check runs with docs/adr | neither reports a failure |
| EX-42 | RULE-1 | boundary | The approved docs/knowledge/tp/TP-01-a.md says "ADR: ADR-014", docs/knowledge/adr/ADR-014-x.md is Accepted and docs/adr/ADR-014-y.md is Proposed | status runs under format 5 | it reports no failure |
| EX-43 | RULE-1 | negative | The approved docs/knowledge/tp/TP-01-a.md says "ADR: ADR-014", docs/knowledge/adr/ADR-014-x.md is Proposed and docs/adr/ADR-014-y.md is Accepted | status runs under format 5 | it fails with "ADR-014 is still Proposed" |
| EX-44 | RULE-1 | negative | The approved docs/knowledge/tp/TP-01-a.md says "ADR: ADR-014", and only docs/orders/adr/ADR-014-z.md exists, Accepted | status runs under format 5 and the TP check runs with docs/adr | status fails with "ADR-014 has no ADR file" and the TP check fails with "ADR-014 has no file in docs/adr" |
| EX-45 | RULE-1 | negative | The approved docs/tp/TP.md says "ADR: ADR-014", and only docs/knowledge/adr/ADR-014-x.md exists, Accepted | status runs under format 5 and the TP check runs with docs/adr | status fails with "ADR-014 has no ADR file" and the TP check fails with "ADR-014 has no file in docs/adr" |
| EX-46 | RULE-1 | boundary | The approved docs/tp/TP.md says "ADR: ADR-014", docs/adr/ADR-014-y.md is Proposed and docs/knowledge/adr/ADR-014-x.md is Accepted | status runs under format 5 | it fails with "ADR-014 is still Proposed" |
| EX-47 | RULE-1 | negative | The approved docs/knowledge/tp/TP-01-a.md says "ADR: ADR-014" and no ADR file exists | status runs under format 5 and the TP check runs with docs/adr | status fails with "ADR-014 has no ADR file" and the TP check fails with "ADR-014 has no file in docs/adr" |
| EX-48 | RULE-1 | boundary | The approved docs/knowledge/tp/TP-01-a.md says "ADR: ADR-014" and no ADR file exists | status runs under format 4 | it warns "WARN (format 5): " followed by "ADR-014 has no ADR file" and reports no failure |

## Files
| Path | Create or change | Holds |
|---|---|---|
| `scripts/check.ts` | Change | One lookup of a cited ADR, used by `chainStatus`, `checkTp` and the `tp` command (EX-40 to EX-48) |
| `test/check.test.ts` | Change | The EX-40 to EX-48 tests and a seeded property test |
| `.changeset/slice-adr-lookup.md` | Create | A patch changeset: status and the TP check find a cited ADR in the TP's own slice first, then in docs/adr/ |

## Reuses
- `scripts/check.ts` `adrFileFor`: the one file match for a cited ADR, legacy names included.
- `scripts/check.ts` `docStatus`: the status read from an ADR file.
- `scripts/check.ts` `projectRoot`: the project that holds a document, through the last `/docs/` of its path.
- `scripts/kinds.ts` `ADR_NAME`: which files are ADR files.
- `scripts/kinds.ts` `RESERVED`: the folders that are not slices.
- Precedent: SPEC-08-1-adr-file-names.md, which made status and the TP check find ADRs by one rule.

## Tests first
FR-CHAIN-08-1, EX-40, EX-41, EX-42, EX-43, EX-44, EX-45, EX-46, EX-47 and EX-48, written before the code, in `test/check.test.ts`, one test per example, each tagged on the lines above it with `// covers: chain/FRD-08/EX-40` through `// covers: chain/FRD-08/EX-48` as it corresponds; the EX-40 test also carries `// covers: chain/FRD-08/FR-CHAIN-08-1`. Each test builds a temporary project with an approved PRODUCT, docs/tp/TP.md, knowledge PRD and FRD-01, and writes the files of its row, taking templates/TP.md and templates/ADR.md with valid sections and citations. Run `bun scripts/check.ts status .` in that project with .scriptorium/config.json at format 5 (format 4 for EX-48), and `bun scripts/check.ts tp <TP> docs/adr --root docs`, and expect exactly the result of the row: exit 0 and no FAIL line for EX-40, EX-41 and EX-42; exit 1 and the named failure for EX-43 to EX-47; exit 0 with the warning for EX-48. EX-40, EX-41 and EX-42 are the good inputs; EX-43 to EX-47 are the mutants. Run the new tests before changing the code: EX-40 and EX-42 must fail.
Property test, tagged `// property: chain/FRD-08/EX-40` beside `// covers: chain/FRD-08/EX-44`: seed 73, 100 iterations, each picking a number from 100 to 199 with a slice TP citing it; write an Accepted ADR of that number in only the adr folder of the orders slice and expect status to fail with "has no ADR file"; then also write it in the adr folder of the knowledge slice and expect status to pass.

## Build
Add to `scripts/check.ts`:
```ts
function sliceAdrDir(tpPath: string): string | undefined
function citedAdr(tpPath: string | undefined, adrDir: string, id: string): string | undefined
```
- `sliceAdrDir`: when the resolved TP path, with forward slashes, ends in `/docs/<slice>/tp/<file>` after its last `/docs/`, and `<slice>` is not in RESERVED and does not start with `.`, return `<docs>/<slice>/adr`; otherwise undefined.
- `citedAdr`: return the full path of the file `adrFileFor` finds in `sliceAdrDir(tpPath)`, else the one it finds in `adrDir`, else undefined. List only files matching ADR_NAME, sorted, and none for a folder that does not exist. No other slice is read. When the slice file exists it wins, whatever its status.
- `chainStatus`: for each id of an approved TP, call `citedAdr(x.path, join(dd, "adr"), id)`. No file: the same "[format 5] ... has no ADR file" failure. A file in docs/adr: use the ADR already in docs, as today. A file in the slice: read its status with `docStatus(readFileSync(file, "utf8"), "ADR")` and fail with "approved, but <id> is still <status>" unless it is Accepted. Do not add slice ADRs to the returned `docs`.
- `checkTp`: use `citedAdr(tpPath, adrDir, adr[1])` in the loop over decisions; keep the message "<TD>: <id> has no file in <adrDir>".
- `tp` command: in `notAccepted`, resolve each id with `citedAdr(resolve(a), b, id)` and read the file found, applying the existing legacy status rule to it. Also run `checkAdr` on each distinct cited ADR found in a slice folder that is not legacy. Keep checking every ADR of the given folder as today.
- Not a format-gated rule: it finds ADRs that exist today. Keep the missing-ADR failure tagged format 5.

## Done when
`bun test test/check.test.ts --timeout 120000`

## Out of scope
`scripts/hook-doc-check.ts`, which keeps passing docs/adr and so gets this lookup through the `tp` command; the texts of the skills that name docs/adr/, updated separately; listing slice ADRs in status, the graph and orphans; checking more than one ADR id after a single "ADR:".

## Open questions
None.
