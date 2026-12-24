# REQ-56: A measured size criterion for specs, and agent feedback as labelled issues

Status: Accepted

## Summary

A spec is handed to a writer agent that has no context and cannot ask. If a spec is long or unclear, every fresh agent stumbles on the same point. `lint-docs` already caps a spec at 80 lines (D-5); the cap stays, but its message must say to split, and the size is measured (lines and quoted rows) before any new limit. This request also asks for a way for agents to report an unclear spec, check or skill as GitHub issues with one label, so the maintainers can turn them into improvements.

Last change: 2026-12-18, accepted by the owner (D-65): cap stays at 80, rows measured, issues by hand after a duplicate search

## Who asked and when
The owner, 2026-12-18, in the lead session, while syncing the split of work with the Augur repo.

## What they said
The owner wants specs that are complete and short: many small specs with clear criteria, each one possible to delegate. Their reasoning: new agents with no context all look for the same thing and make the same mistakes wherever something is unclear, so a written rule is not enough; the limit must be a criterion a tool measures. They also want the feedback from those agents to arrive as issues with their own label, which the maintainers then take to improve the chain.

## The problem behind it
`lint-docs` caps a spec at 80 lines (`CAPS` in `scripts/lint-docs.ts`, D-5), and the skill text says at most 3 files. The 116 specs of this repo are far under the cap (40 to 66 lines, median 46), so it never bites, and its message does not say to split the spec. Nothing measures whether each quoted row is one line a writer can pass or fail on its own. When a writer does fail or has to guess, the finding is written by the lead by hand into the rework queue, and an unclear spec seen by many agents is counted once.

## Evidence
- Measured 2026-12-18 on this repo: 116 specs, 40 to 66 lines, median 46, p90 50; largest `docs/metrics/specs/SPEC-05-1-judgment-prevention.md` (66 lines).
- Quoted rows per spec, measured 2026-12-18 on the same 116 specs: min 1, median 3, p90 7, max 15 (`docs/metrics/specs/SPEC-01-2-repeat-and-prevention.md`); 2 specs have a row over 400 characters. A row limit of 10 would fail one existing spec, so no row limit is set yet.
- Augur PR #40 (REQ-28) logs every writer run with a "writer asked" field and sends the lead to the rework queue when it is yes. That gives findings per run, but not a place for a fresh agent to report an unclear rule.
- Unknown: how many specs would fail a 70-line limit in other projects that adopted Scriptorium.

## Decision
Accepted, owner 2026-12-18, D-65:
- SC-1: the SPEC cap in `lint-docs` stays at 80 lines (owner: ten lines change little). Its message for a spec says "split the spec", not "shorten the text". Lines and quoted rows per spec are measured and the numbers kept here; a limit on rows is decided later from them.
- Before drafting an issue the lead searches the open ones for the same gap and adds to that one instead of opening a second. Issues are never created automatically.
- A label `agent-feedback` on the repo. An agent writes the text of an issue (what it was doing, which spec, check or skill, what was unclear). Only a gap in Scriptorium itself (its format, a template, a skill or `check.ts`) becomes an issue; a spec that is unclear only because of what a project wrote stays a row in that project's own rework queue. The lead shows the draft to the owner and publishes it only after the owner says yes. No product or project names go in the issue: the repo is public.
- A new skill tells an agent how to write that text. A hook for it is not proposed until writing by hand proves costly.
