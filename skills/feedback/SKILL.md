---
name: feedback
description: Report a failed step or an unclear rule of the Scriptorium chain; records a finding in the project's rework queue and, only when the gap is in Scriptorium itself, drafts an issue for the owner. Use when any step of the chain fails, or a rule, template, skill or check was unclear.
---

# Feedback

## Why

Every step of the chain can fail or be unclear: request, PRD, FRD, UX, TP, spec, build, test, check, review, lead, team practice, CI.
Whoever works the step is the first to know.
Reporting it is part of the work, not extra.

## Record it in the project

Add one row to the open findings table of `docs/metrics/rework.md`:

`| R-n | date | change | cause | finding |`

`change` is the SPEC id or document, and `cause` is a C-n from the cause list of that file.
Pick the cause by the step that should have caught it.
A new cause is the owner's decision: never add one.
When the project has no `docs/metrics/rework.md`, say so in your report instead.

## When to draft an issue for Scriptorium

Only when the gap is in Scriptorium itself: its format, a template, a skill or `check.ts`.
Examples: the spec format let the gap through; a check passed a spec a writer could not finish.
If the spec is unclear only because of what this project wrote, the `R-n` row is all there is: draft no issue.

## How to draft it

Before drafting, search the open issues with the label `agent-feedback` for a duplicate of the same gap:

`gh issue list --label agent-feedback --search "<keywords>"`

If one matches, add the new evidence as a comment draft to that issue and do not draft a second.
The draft has: what you were doing, which skill, check or template, what was unclear or failed, what you expected.
The repository is public, so put in it no project, product or person names and no private paths.
Show the draft to the owner and create nothing without their yes.
Issues are never created automatically.

## Report

Say in the final report which row you added, and whether a draft is waiting for the owner.
