# REQ-65: A document is reviewed by a fresh reader before the owner is asked

Status: Accepted

## Summary
Specs, technical proposals and FRDs reach the owner with gaps, and the owner finds them by asking. The checks read the form of a document, not whether it is right. The ask: the harness, not the owner's memory, makes sure that a fresh session writes each document, that a fresh reader reviews it, and that `approve` refuses a version nobody reviewed. It is shared with Augur, which owns everything after the approval. It stays open until new documents show that the failure stopped.

Last change: 2026-12-23, the aim is to close gaps, not to report them (D-74); the refusals hold everywhere from the release (D-75)

## Who asked and when
The owner, 2026-12-22, after the same failure in several sessions and projects. Two other sessions sent field reports that day.

## What they said
Every document comes with filler or missed gaps. The mechanisms built so far do not work in general: nobody files feedback unless told, and everything depends on the owner remembering. It must work with everyday models at medium effort. Release, look, and release again, but do not close it until it is clear that the failure no longer happens.

The same day, on the proposal: finding gaps is not the task, closing them is. Look things up before proposing. Once it is proposed, go back over it point by point and see whether anything does not fit. What can be resolved is resolved there; what cannot is asked of the owner, or of whoever is doing the work, and the answer closes the gap. A line that says whether a gap was found serves nobody.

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
Accepted, owner 2026-12-23, D-73. Order: the review and the block in `approve` first (SD-2 to SD-5), then the fresh session that writes (SD-1), then the part shared with Augur (SD-6, SD-7). SD-3, SD-7 and SD-8 were changed by the owner the same day, D-74.
- SD-1, write: `/scriptorium:spec`, `tp`, `frd` and `prd` each open a fresh session on the model the project names for documents, at medium effort. It writes from the approved parents, not from the conversation, and looks up what it claims about the code or a tool before it writes it. What only the conversation holds goes first into a request or a decision.
- SD-2, review: one command starts one fresh reader on a throwaway copy. The reader goes over the document point by point against its parents and the code, and says what does not fit; "it can be built as it is" is a full answer. The command writes the record of the review: the result, the content hash, the model and the date. No agent writes that record by hand. It runs before the owner is asked.
- SD-3, close: each gap that would make the built result wrong is closed in the document. What the parents, the code or a source can settle is settled there; what they cannot is asked of the owner, one question at a time, and the answer closes it. A fresh reader then reviews the new version, until a review finds no such gap. After three reviews that still find one, the owner is told: the document is probably too large or a decision is missing.
- SD-4, `approve` refuses when no review record matches the content, when the parent is not approved, or when the done command of a spec that is not built already passes. A refactor or operations spec whose command stays green names that exemption in the spec. The output of the failing command is kept in the record. The refusals hold in every project from the release that brings them, whatever its format (D-75).
- SD-5, a later change: a document approved again needs a review of the change only. Documents approved before the release stay approved.
- SD-6, split with Augur: Scriptorium owns everything up to the owner's yes. Augur owns the build, the run of the done command after it, and the code review when the risk calls for it. A Scriptorium command records that the done command passed after the build, as it recorded the failure before it. In a project with Scriptorium, Augur's brief steps aside for the request and the chain, so the owner is asked once; without Scriptorium, the brief stays.
- SD-7, after the yes: when the build or the code review meets a gap in an approved document, the work on it stops and nobody guesses. The document is corrected, reviewed as in SD-3 and approved again for that change, and the build goes on. No agent has to report whether it found gaps.
- SD-8, measure and close: a document whose content changed between its approval and the merge of its build had a gap; the history already shows it, so nobody reports it. It closes when ten new documents in a row, in two projects and with at least three FRDs or PRDs, are built with no such change. A change starts the count again. A move to a new format does not count as a change.
- Known limits: the record stops a step that was forgotten, not an agent that forges it on purpose; and a builder that guesses without saying so leaves no trace in the history, so the code review checks the code against the document.
- Not here: a new check script per failure, the Stop hook that blocks on another session's documents (issue 75), and a cheaper re-approval beyond SD-5.
