# REQ-61: Clearing a document does not trip the summary check

Status: Accepted

## Summary

The `summary` job of the pull request check counts the `Status:` and `Approval:` lines as part of a document's body, while the fingerprint ignores them. Clearing a suspect spec rewrites only its `Approval:` line, so the job fails on every cleared spec and each one needs a waiver line. The fix makes the summary check leave out the same two lines as the fingerprint.

Last change: 2026-12-19, accepted by the owner (D-68); opened from PR 71

## Who asked and when
The owner, 2026-12-19, in the session that fixed the Stop hook, after the pull request failed on a check.

## What they said
When a parent document changes, every child has to be approved again, and that costs time and noise. The owner wants that cost smaller and measured, and agreed to remove this one failure.

## The problem behind it
Editing FRD-01 left 12 specs suspect. Clearing them rewrote one line in each, and the `summary` job failed on all 12 ("body changed, ## Summary did not"). A waiver line fixed it by hand. Two checks apply one rule differently: the fingerprint leaves out the first `Status:` and `Approval:` lines, the summary check does not (R-121).

## Evidence
- PR 71, 2026-12-19: `summary` failed on 12 specs whose only change was the `Approval:` line; passing needed a waiver line and a second push.
- This request's own FRD change makes 15 specs suspect, so the same failure will come back.
- Unknown: how often adopting projects clear a parent.

## Decision
Accepted, owner 2026-12-19, D-68:
- SD-1: the summary check leaves out the first `Status:` line and the first `Approval:` line above the first `##` heading, as the fingerprint does. A real change to the body still fails.
- SD-2: the FRD gets FR-CHAIN-08-19 with EX-38 and EX-39, so the case cannot come back.
- Not in this request: a command that clears a whole group of specs at once, and a count of how many documents a parent change touches (that belongs to the telemetry request).

Short path: scripts/summary-diff.ts
