# SPEC-10-3: The tracked-path rule skips built specs, deletes and names the variant

Status: Approved (2026-12-17)
Approval: content DH7VynzHPAOG; rows ../frd/FRD-10-specs-checked-against-code.md FR-CHAIN-10-4=YF9ftledxXw4,FR-CHAIN-10-5=PsBpweD8TXLO,FR-CHAIN-10-6=KA-NlcRQeMX5,RULE-4=l5daVvbk579x,RULE-5=Q-H2HrdeMOsH,RULE-6=RbSOEejy7zHa,EX-8=TGLw-ZSr0z03,EX-9=n9q8_TSTroZ7,EX-10=g701pyoMYNir,EX-11=P3C6_uPH_DKT,EX-12=M8WAnfaqxYvK,EX-13=pwQYHrypWZK8
Rests on: ../frd/FRD-10-specs-checked-against-code.md
Fix of: REQ-53
Blocked by: none

## Summary

The spec check skips the tracked-path rule on a spec that is built, accepts a path a Files row marks Delete, and names a tracked file that ends with a rejected path.

Last change: 2026-12-16, first draft

## Rows
Quoted from: ../frd/FRD-10-specs-checked-against-code.md
| EX-8 | RULE-4 | positive | A built spec has a Files row "src/gone.ts, Change" and the path is not tracked | the spec check runs | it reports nothing for src/gone.ts |
| EX-9 | RULE-4 | negative | A spec whose quoted rows are not all covered has the same Files row and the path is not tracked | the spec check runs | it fails with "src/gone.ts is not a tracked file" |
| EX-10 | RULE-5 | positive | A Files row marks "src/old.ts, Delete" and names src/old.ts in Tests first, and the path is not tracked | the spec check runs | it reports nothing for src/old.ts |
| EX-11 | RULE-5 | negative | A Files row marks "src/old.ts, Change" and the path is not tracked | the spec check runs | it fails with "src/old.ts is not a tracked file" |
| EX-12 | RULE-6 | positive | A spec names src/x.ts and git tracks apps/mobile/src/x.ts | the spec check runs | it fails with "src/x.ts is not a tracked file; apps/mobile/src/x.ts is" |
| EX-13 | RULE-6 | boundary | A spec names src/x.ts and no tracked file ends with it | the spec check runs | it fails with "src/x.ts is not a tracked file" and names no other file |

## Files
| Path | Create or change | Holds |
|---|---|---|
| `scripts/check.ts` | Change | `trackedFails` returns nothing for a built spec, exempts a path a Files row marks Delete, and appends "; <tracked file> is" when a tracked file ends with the rejected path (EX-8 to EX-13) |
| `test/check.test.ts` | Change | The EX-8 to EX-13 tests, through the `trackedFix` fixture; EX-8 also carries the property tag |
| `.changeset/tracked-path-built-delete.md` | Create | A patch changeset: the tracked-path check skips built specs, accepts Delete rows and names the tracked variant |

## Reuses
- `scripts/check.ts` `trackedFails`: the path rule this change narrows.
- `scripts/graph.ts` `buildGraph`: the restsOn, quotes and covers edges that tell a built spec.
- `test/check.test.ts` `trackedSpec`: the existing tracked-path fixture this change parallels.
- Precedent: SPEC-10-1-tracked-paths.md.

## Tests first
EX-8, EX-9, EX-10, EX-11, EX-12, EX-13, written before the code; each test carries a covers tag, and EX-8 a property tag.

## Build
`trackedFails` reads the pinned format of the project with `readFormat`, builds the graph once per project root with `buildGraph` and `testFiles`, and treats a spec as built when it is Approved and every id in its Rows carries a covers edge to its parent's row. A Files row whose change cell starts with Delete exempts its path beside a Create row. On a rejected path, the first tracked file ending in "/" + path is named after "; " and before " is".

## Done when
`bun test test/check.test.ts --timeout 120000`

## Out of scope
A path a Files row moves without a Delete row; a tracked variant that is not a suffix of the rejected path.

## Open questions
None.
