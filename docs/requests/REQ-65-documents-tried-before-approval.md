# REQ-65: A document is reviewed by a fresh reader before the owner is asked

Status: Accepted

## Summary
Specs, technical proposals and FRDs reach the owner with gaps, and the owner finds them by asking. The checks read the form of a document, not whether it is right. The ask: the harness, not the owner's memory, makes sure that a fresh session writes each document, that a fresh reader reviews it, and that `approve` refuses a version nobody reviewed. It is shared with Augur, which owns everything after the approval. It stays open until new documents show that the failure stopped.

Last change: 2026-12-23, accepted by the owner (D-73)

## Who asked and when
The owner, 2026-12-22, after the same failure in several sessions and projects. Two other sessions sent field reports that day.

## What they said
Every document comes with filler or missed gaps. The mechanisms built so far do not work in general: nobody files feedback unless told, and everything depends on the owner remembering. It must work with everyday models at medium effort. Release, look, and release again, but do not close it until it is clear that the failure no longer happens.

## The problem behind it
The writer describes a tool or the code from memory, and the rule that says to verify is text the writer may not follow. Claude Code's own guide says the same: a written instruction is followed or not on each turn, and a rule that keeps being missed belongs in a hook. Reporting has the same weakness: it waits for someone to report.

## Evidence
- Another adopting project, one session of 11 days: 495 review findings, 39% of them from the spec stage, and 55% of the serious ones (approximate, counted by text search).
- This repository, git history on 2026-12-22: 127 specs were approved and 53 have two or more approved contents (an upper bound: format changes also approve again).
- SPEC-17-1: its done command passed before any work, 38 tests and exit 0. Of 119 specs checked, one more (SPEC-01-20) has the same defect.
- Review trial, 2026-12-23: FRD-17 with 10 planted errors, three runs each, scored by a judge that did not know the model or the effort, on Sonnet 5.6 and Opus 5.6. The PRD-to-FRD check and the summary check reported none of the 10. Sonnet at medium effort found 9, 9 and 9, about $0.50 a run; Opus at medium 8, 10 and 7, about $0.90; Opus at xhigh 7, 9 and 9, about $1.80. Sonnet missed the same error every time. The judge found no false alarm.
- Writing trial, same day: Opus wrote FRD-17 again from its approved parents. Of 13 gaps the real first draft had, medium effort closed 9, 11 and 11 (about $2), xhigh 7, 10 and 9 (about $3.70). No run closed them all.
- The readers also found real gaps in the approved FRD-17. Two were confirmed by running the code: editing a child document ends the measured re-approval early, and EX-6 expects a refusal that `approve` does not make, because it accepts a document whose parent is a draft.
- A reader never reaches zero: on a spec already corrected, three readers still found 4 or 5 rarer gaps each. So the review needs a stop rule.
- A plugin skill can open a fresh session on a named model from any other session: tried with a probe skill, not yet with ours.
- Limits: the errors were planted by the session that designed the trial, the documents were already solved, and three runs a side show only large effects.
- The need was already written in issues 20, 69 and 75 and stayed open.

## Decision
Accepted, owner 2026-12-23, D-73. Order: the review and the block in `approve` first (SD-2 to SD-5), then the fresh session that writes (SD-1), then the gap record with Augur (SD-6, SD-7).
- SD-1, write: `/scriptorium:spec`, `tp`, `frd` and `prd` each open a fresh session on the model the project names for documents, at medium effort. It writes from the approved parents, not from the conversation. What only the conversation holds goes first into a request or a decision.
- SD-2, review: one command starts one fresh reader on a throwaway copy and writes the record of the review: the findings, the content hash, the model and the date. No agent writes that record by hand. It runs before the owner is asked.
- SD-3, stop rule: the writer corrects once, and a second fresh reader reviews the corrected version. What is still open is shown to the owner with the document, and the owner decides.
- SD-4, `approve` refuses when no review record matches the content, when the parent is not approved, or when the done command of a spec that is not built already passes. A refactor or operations spec whose command stays green names that exemption in the spec. The output of the failing command is kept in the record.
- SD-5, a later change: a document approved again needs a review of the change only. Documents approved before the release stay approved.
- SD-6, split with Augur: Scriptorium owns everything up to the owner's yes. Augur owns the build, the run of the done command after it, and the code review when the risk calls for it. A Scriptorium command records that the done command passed after the build, as it recorded the failure before it. In a project with Scriptorium, Augur's brief steps aside for the request and the chain, so the owner is asked once; without Scriptorium, the brief stays.
- SD-7, measure: Scriptorium has one command that records a gap found after the approval, with the id of the document. Augur's build and review agents end their report with `Gaps: none` or `Gaps: <document>: <text>`; an Augur hook does not let them finish without that line, and calls the command when it names a gap. Two signals are recorded with no agent reporting them, as possible gaps to look at: a write refused because the spec does not name the file, and a done command that still fails after the build. The hook is not tried yet.
- SD-8, close: ten new documents in a row, in two projects and with at least three FRDs or PRDs, are built with no gap found after the approval. A document counts only when its build and its review ran through the recording of SD-7. A gap starts the count again. The first one is the correction of FRD-17.
- Known limits: the record stops a step that was forgotten, not an agent that forges it on purpose, and an agent can still write `Gaps: none` without looking.
- Not here: a new check script per failure, the Stop hook that blocks on another session's documents (issue 75), and a cheaper re-approval beyond SD-5.
