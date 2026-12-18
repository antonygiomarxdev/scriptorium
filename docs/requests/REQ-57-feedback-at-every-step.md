# REQ-57: Every step of the chain tells its agent to give feedback when something fails

Status: Accepted

## Summary

Feedback today is one step done by hand: the lead writes a finding in the rework queue after something went wrong. The agents and people who work each step (documents, specs, delegation, build, review) are not told that reporting a failure or an unclear rule is part of their work, so most of it is lost. This request asks that every skill of the chain carries a short "If it fails" block pointing to one shared rule, and that a check fails a chain skill without it. The shared rule says what to record in the project and when to draft an issue for Scriptorium itself.

Last change: 2026-12-18, accepted by the owner (D-66); row ids FB-1 to FB-4 added so specs can quote them

## Who asked and when
The owner, 2026-12-18, in the lead session, after REQ-56 was accepted.

## What they said
The owner says the feedback must not be one warning line from one check. Every step of the process, from writing the documents and specs, to delegating, to building, should give feedback when something is failing, and the people and agents doing the step must know that giving it is their job. The maintainers then find the best way to use that feedback as it arrives.

## The problem behind it
The rework queue already names the steps where a finding can arise: request, PRD, FRD, UX, TP, spec, build, test, check, review, lead, team practice and CI. But of the 21 skills in `skills/`, only `adopt` mentions feedback. An agent reading the `frd` or `spec` skill is never told what to do when the rule it follows is unclear or wrong, so it guesses, and the next agent guesses the same way. REQ-56 covers only one piece of this (an `agent-feedback` issue for a gap in Scriptorium); this request covers the duty at each step and takes over the issue-drafting skill from REQ-56.

## Evidence
- 21 skills in `skills/` on 2026-12-18; `grep -il feedback skills/*/SKILL.md` finds one (`adopt`).
- `docs/metrics/rework.md` holds 15 causes by step and 49 open findings for C-1 (a missing FRD example) alone; all were written by the lead by hand.
- Augur PR #40 (REQ-28) makes the lead log every writer run and write an `R-n` row when the writer asks or fails; that covers the build step only.
- Unknown: which steps lose the most feedback today. The first findings after this ships show it.

## Decision
Accepted, owner 2026-12-18, D-66. The rows a spec builds:

- FB-1: one new skill `feedback`: what to record at the step, the `R-n` row with step and cause for the project, and a draft `agent-feedback` issue only when the gap is in Scriptorium itself (format, template, skill, `check.ts`). The lead searches open issues first, shows the draft to the owner, and never creates it automatically.
- FB-2: each chain skill ends with a block "If it fails" of at most three lines, pointing to the `feedback` skill.
- FB-3: a test fails a chain skill without that block; its test passes a good skill and fails a mutant without it.
- FB-4: the work goes in small specs: the `feedback` skill and the check first, then a few skills at a time.
- Augur hooks that remind an agent at a step are a later decision, after the first findings.
