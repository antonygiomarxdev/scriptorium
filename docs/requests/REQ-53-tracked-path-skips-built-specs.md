# REQ-53: The tracked-path check skips a built spec and a deleted path

Status: Open

## Summary

The format 4 tracked-path rule fails a path named in Files, Tests first or Done when if git does not track it, unless a Files row marks it Create. A path that a later change deleted or moved therefore fails forever once its spec is built. An adopted project reports 643 such findings across 366 specs, 92% of its distance from format 3 to format 4. The rule exists to stop a builder being sent to a path that does not exist, and a built spec is history in the chain already. This request asks to skip a built spec, accept a path a Files row marks Delete, and name a tracked variant of a rejected path when one exists.

Last change: 2026-12-16, opened from issue #34 and its comment

## Who asked and when
The owner reported the adopter's data on GitHub issue #34 (2026-12-16) and the lead answered there the same day.

## What they said
> The format 4 step lists 696 findings in 366 specs, and 643 of the 696 are `is not a tracked file`... most of them are built specs whose files a later PR deleted or moved... If the rule is meant to constrain specs not yet built, say so in the check ... and format 4 becomes reachable ... if it is meant for built specs too, then a deletion fix upstream costs 366 re-approvals per adopter here.

## The problem behind it
FRD-10 RULE-1 comes from REQ-14: a spec naming a file that does not exist fails only when a builder hits it, so the spec check catches a wrong path before a build starts. The code (`trackedFails` in `scripts/check.ts`) applies the rule to every spec, built or not, and exempts only a Files row marked Create. FRD-01 and FRD-02 already treat a built spec as history: drift and the quote check skip it. A Files row marked Delete is not exempt either, so a spec that deletes a file fails the moment it is built.

## Evidence
- Issue #34 comment, 2026-12-16: 696 findings in 366 specs at format 4; 643 of them are `is not a tracked file`.
- `scripts/check.ts` `trackedFails`: only `Create` rows are exempt; it never reads whether the spec is built.
- FRD-02 RULE-9 "A built spec is history: the quote check skips it" and FRD-01 FR-CHAIN-01-18, drift skips a built spec.

## Decision
Open. Proposed: the tracked-path rule skips a spec that is built (every row it quotes has a covers tag in a test committed on the default branch) and accepts a path a Files row marks Delete. When it rejects a path, it also names a tracked variant of that path when one exists (asked on issue #34: 170 of 225 path findings in not-built specs were a missing app-folder prefix). This changes FRD-10 and needs the owner's approval and a small spec; the built state is computed from covers tags, which a project at format 4 also has.
