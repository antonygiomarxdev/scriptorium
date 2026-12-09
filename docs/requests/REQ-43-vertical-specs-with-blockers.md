# REQ-43: Vertical specs that name what blocks them

Status: Accepted

## Summary

When an FRD or TP is split into specs, nothing says what shape a spec has or in what order they build. Make each spec a thin vertical slice that can be demoed alone and fits one fresh context, and give it a Blocked by line that names the specs that must be built first. A refactor that makes the change easy comes first. The team pile takes the Blocked by edges as `blockedBy`.

Last change: 2026-12-07, LD-5, the specs that exist get "Blocked by: none" from one command (D-57); before that 2026-12-03, accepted by the owner (D-44)

## Who asked and when
The owner, 2026-12-03, after sharing a guide to the open-source agent skills at [mattpocock/skills](https://github.com/mattpocock/skills) (MIT) and agreeing to adopt four of its patterns.

## What they said
> (Paraphrased.) Cut the work into thin slices that each show something, say which slice waits for which, and make the code easy to change before changing it.

## The problem behind it
The spec skill limits a spec to three files and one done command, but not its shape. A split by layer gives specs that cannot be shown alone, and the order lives in the lead's head, so the team pile gets no edges and starts blocked work or waits on free work.

## Evidence
The source pattern is skills/engineering/to-tickets in that repository: vertical slices, each demoable and sized for one context, with blocking edges between them. Here: skills/spec Split step; the pile's `blockedBy` field is empty unless the lead sets it by hand. Unknown: how many returned specs failed because a prior spec was missing.

## Decision
Accepted, owner 2026-12-03, D-44, including the check of LD-2.
- LD-1: each spec is a thin vertical slice, demoable alone, and fits one fresh context.
- LD-2: each spec has a Blocked by line naming the specs that must be built first, or `none`. A check fails a name that is not a spec of the same parent or an earlier one.
- LD-3: a refactor that makes the change easy is a spec of its own and comes first.
- LD-4: the team pile takes each Blocked by edge as `blockedBy` of the task.
- LD-5: the specs that already exist, all built, get the line `Blocked by: none` from one command that inserts it where it is missing and writes only what changes (D-57 (2)).

Short path: examples/larder/docs/pickups/specs/SPEC-01-1-decide-a-booking.md
Short path: examples/larder/docs/pickups/specs/SPEC-01-2-take-the-place.md
Short path: examples/larder/docs/pickups/specs/SPEC-01-3-say-it-in-two-languages.md
Short path: examples/larder/docs/pickups/specs/SPEC-01-4-slot-invariants.md

Related, not duplicated: [REQ-1](REQ-1-small-specs.md) made specs small enough for one small agent to finish; this adds the vertical shape and the blocking edges. [REQ-40](REQ-40-coverage-before-build.md) proves that the specs of a parent together quote every id; this request fixes the shape and order of each spec. Coverage says nothing about either, and the two checks run together in the refine flow.

Skill touched: `spec`.
