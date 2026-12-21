# REQ-62: Local timing telemetry for the checks

Status: Accepted

## Summary

The owner wants to know how long the checks and approvals take, above all when a parent document changes and every child must be approved again. The ask is a local, opt-in timing log written by `drift`, `approve` and `spec`, and a `check.ts timings` command that summarizes it. Nothing is sent anywhere; sharing is a manual paste into an issue with the owner's yes.

Last change: 2026-12-20, D-71 adds the project mark and the record of `clear` to SD-2 and SD-3; FRD-17 holds the exact rows

## Who asked and when
The owner, 2026-12-19, in the Scriptorium working session, after noticing how long tests and approval commands take.

## What they said
The owner sees the lead run tests that take very long, and approval commands that also take long, and asked whether the project has metrics for that. They want telemetry, kept local at first: a path on each computer that the tool writes to, reviewed by the team every so often. They did not want a shared GitHub issue for it yet, since for now only the team uses it. Another adopting project has many more documents than this one. There, when a parent document moved, all its children changed state and had to be approved again, and nobody knows how long that takes.

## The problem behind it
Nothing measures how long a check, an approval or a re-approval takes, so the cost of a parent change is felt but not known. Two cases in this repository show it: editing FRD-01 left 12 specs suspect and editing FRD-08 left 15, each needing its own `clear`. The lead measured by hand: `drift` 1.1 s, `approve` 0.9 s, the full local test run about 8 minutes against under 2 minutes in CI.

## Evidence
- 2026-12-19, FRD-01: 12 child specs suspect after one parent edit. FRD-08: 15.
- By-hand timings above, one machine, one day.
- Unknown: how large the cost is in a project with many more documents, and how often a parent changes there.

## Use cases
The first one is the owner's. The rest are the lead's proposals, for the owner to keep or drop:
- UC-1 (owner): after a parent document changes, how long and how many documents it takes until every child is approved again.
- UC-2 (lead): which check dominates the wait, per chain size, so the slowest one is the one that gets fixed.
- UC-3 (lead): how long each test file takes, here and in CI, because one file takes about 5 of the 8 local minutes.
- UC-4 (lead): whether a release made a check slower, by comparing the same command across versions.
- UC-5 (lead): the time the Stop hook and the pre-commit gate add to each turn and each commit.
- UC-6 (lead): days from a spec draft to its approval, read from the approval dates, to see where work waits for the owner.
- UC-7 (lead): rounds and minutes the writer needs per spec, and how many of its outputs fail the format check.
- UC-8 (lead): how many times one document is approved again, to find the parents that churn.

## Decision
Accepted, owner 2026-12-20, D-69:
- SD-1: the log is a file outside the repository, with a configurable path, written only when one line in the project config turns it on.
- SD-2: each line holds the date, the command, the duration, the number of documents in the chain and the number of suspect documents. It holds no file or project names.
- SD-3: the first cut serves UC-1 and UC-2: it writes a line from `drift`, `approve` and `spec`, and `check.ts timings` summarizes the log per command and per chain size. UC-3 to UC-8 come later, only the ones the owner keeps.
- SD-6 (D-71): each line also holds a project mark, the first 8 characters of the oldest root commit id, and `clear` writes a line too. FRD-17 and R-CHAIN-41 count the same six fields and four commands.
- SD-4: nothing is sent automatically. Sharing is a manual paste into an issue, with the owner's yes, as `feedback` does.
- SD-5: after the first cut come UC-3 and UC-5. UC-4 waits until several releases have data. UC-6, UC-7 and UC-8 stay listed with no date.
- Not in this request: a shared issue for telemetry, and a command that clears a group of specs.
