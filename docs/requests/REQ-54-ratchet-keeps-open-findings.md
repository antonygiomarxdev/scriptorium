# REQ-54: A ratchet prevention keeps its open findings in the log

Status: Open

## Summary

A rework cause whose prevention is a ratchet (a baseline count that may only fall) currently fails the rework check while it still has open findings: FRD-01 DT-4 fails findings dated on or after the cause's Since and DT-5 fails older ones with "remove it from the log". A ratchet is the prevention for a cause whose legacy findings are still there, so naming one forces deleting those rows first and erases the history the baseline measures. This request asks that a ratchet prevention accept the open findings of its cause the way `judgment:` does, with a note and not a failure.

Last change: 2026-12-16, opened at an adopting project's request on issue #34

## Who asked and when
An adopting project, through an Orca message quoted on GitHub issue #34 (2026-12-16), while preparing its format 4 migration.

## What they said
> scripts/rework.ts DT-4/DT-5 fails a CHECK prevention with "did not prevent R-n" for open findings dated on or after the cause's Since, and with "closed by CHECK-n, remove it from the log" for the older ones. A ratchet exists precisely to hold a legacy count (a Baseline of N): under the current rule, declaring one for a cause ... means deleting all ... rows first, which erases the history the ratchet is measuring. If a prevention of kind ratchet ... accepted open findings the way `judgment:` does — printed with the reason, not failing — we could move the cause to a real ratchet in the same release.

## The problem behind it
FRD-05 defines a ratchet as a baseline count kept in a file that may only fall. FRD-05 DT-5 sends a proven row of any kind to FRD-01 DT-4 to DT-6, so a ratchet is judged as a command prevention: any open finding of its cause fails. But a ratchet exists for a cause with too many existing findings to fix at once; its findings stay open in the queue until fixed and the count may only fall. The current rule makes that impossible without deleting the findings and losing their record.

## Evidence
- `scripts/rework.ts` lines 107-111: for any proven check, open findings dated from `since` fail with "did not prevent" and older ones with "closed by ..., remove it from the log".
- FRD-05 RULE-1: "a ratchet whose baseline may only fall"; FRD-05 DT-5: "a proven checks row of any kind" then "As FRD-01 DT-4 to DT-6".
- The adopting project's cause has 52 open findings that the ratchet would measure.

## Decision
Open. Proposed: for a prevention of kind ratchet, the open findings of its cause do not fail the rework check; they are listed as a note like `judgment:`, and the baseline row still holds the count. This changes FRD-05 and FRD-01 and needs the owner's approval.
