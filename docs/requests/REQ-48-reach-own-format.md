# REQ-48: Scriptorium reaches its own newest format

Status: Accepted

## Summary

The version keeps rising, but this repository is still pinned at format 2 while the newest is 5 and new rules ship as format 6. The format 3 rework rule accepts only a checks command with a replay as a cause's prevention, most causes are judgment calls, and this repository's own 15 causes all read `none`. Formats move one at a time, so format 3 also blocks 4 and 5. Goal: Scriptorium reaches its own newest format before it ships rules for the next one, and no rule ships that this repository cannot meet.

Last change: 2026-12-10, accepted by the owner with LD-1, LD-2 and LD-3 (D-58)

## Who asked and when
The owner, 2026-12-10, in GitHub issue #37 (https://github.com/antonygiomarxdev/scriptorium/issues/37), after measuring an adopting private project, and in a comment on the same issue that checked this repository.

## What they said
> (Paraphrased.) The format 3 rework rule cannot be met by a project with real findings: the only prevention it accepts is a command with a replay, and most causes are judgment calls a command cannot catch. Because migration is one format at a time, it also hides the later rules that would do work now, such as the tracked-file rule of format 4. Scriptorium does not meet its own rule either. Allow a gate, a hook or a baseline ratchet as a prevention; or let a project adopt later rules out of order; or split judgment causes into mechanical ones.

## The problem behind it
- `.scriptorium/config.json` reads `{ "format": 2 }` and has not changed since the pin was introduced in d6329f5 (2026-11-20). The package is at 0.15.0 (`package.json:3`); `NEWEST` is 5 (`scripts/format.ts:5`); the rules of REQ-43 and REQ-47 are tagged format 6, so this repository has never run under the rules it ships since format 3.
- `scripts/rework.ts:67-84`: for a cause with 2 or more open findings, the Prevention cell must name a `CHECK-n` row of `docs/CHECKS.md` with a non-empty Replay, and the open findings must then be gone. Nothing else counts as a prevention: not a gate stage, a hook, a review rule or a baseline that may only fall.
- `docs/metrics/rework.md:20-34`: 15 causes, every Prevention cell `none`; C-1's Open cell reads 24, and the status check counts 49 findings of C-1 in the log. This repository has no `docs/CHECKS.md`, so no prevention could be named at all.
- `bun scripts/check.ts status` prints 12 `WARN (format 3)` lines today; at pin 3 they would be 12 failures.
- Formats go one at a time (`scripts/migrate.ts:1-2`), so the unreachable format 3 also blocks formats 4 and 5.

## Evidence
- This repository: the numbers above, read on main at 2486781, 2026-12-10.
- The adopting project, 2026-12-09, changing only its pin: 0 status failures at pin 2, 12 at pin 3, from 184 open findings in 12 causes. By the owner's reading, 8 of those 12 causes cannot become a command without inventing one, and a check invented for such a cause passes every time it runs.
- The same project's dry run to format 4: 614 findings in 320 specs, 584 of them untracked paths, and no mechanical rewrite. The format 4 tracked-file rule is the prevention for its largest cause, 45 findings, yet it sits behind format 3.
- Related: issue #34, a built spec that deletes a file can never pass the tracked-file check again.
- Not measured: how many other projects stay at format 2 for this reason.

## Decision
Accepted, owner 2026-12-10, D-58, with LD-1, LD-2 and LD-3 as written. LD-1 is built as metrics FRD-05, LD-3 as chain FRD-16, and LD-2 is ops work on this repository.
- LD-1 (the issue's option 1): a prevention may be a checks command, a gate or hook stage, or a baseline ratchet (a count that may only fall and is refused when it rises), each with a replay of the failure it stops. The rework check accepts any of the three. A judgment cause no tool catches stays open and visible; it is not closed by a check that cannot fail.
- LD-2: Scriptorium migrates itself from format 2 to 5 as part of this request, one format at a time, writing the preventions LD-1 allows for its own causes and fixing what each format fails.
- LD-3: a release that adds a rule of format N needs this repository pinned at N-1 or above; otherwise the rule waits. The release check enforces it.
- Not taken now. Option 2, adopting a later format's rules out of order: it breaks the one-way, one-step promise of formats (FRD-03) and makes the pin say less; LD-1 removes the reason to want it. Option 3, splitting judgment causes into mechanical sub-causes: a research project about which review findings can become checks; worth a request of its own once LD-1 shows which causes stay open.
