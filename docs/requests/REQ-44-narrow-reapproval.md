# REQ-44: Re-approve only what a change touches

Status: Open

## Summary

A small change to a document often makes many documents ask for re-approval, because the fingerprint of a parent covers its whole body and every child records it. Narrow what makes a child suspect to what it actually rests on, without letting a child rest on a changed row unseen. Recommended: a row-level fingerprint for specs, widened to the rules their rows cite. Options B to E are weighed below.

Last change: 2026-12-03, opened from the owner's report

## Who asked and when
The owner, 2026-12-03, in the session that built REQ-41, after adding rows to FRD-01 made an approved spec suspect.

## What they said
> (Paraphrased.) A small change should not ask me to approve so many documents again. This needs to improve.

## The problem behind it
Drift fingerprints a document's whole normalized body; only the Status, Approval, Links and Last change lines are left out. A child records the fingerprint of its parent, so any edit to the parent makes every child suspect. The owner's case: SPEC-01-1 quotes only EX-33 and EX-34 of FRD-01, yet adding EX-35 to EX-41 and FR-CHAIN-01-19 to 21 to that FRD made it suspect. A spec already quotes its rows verbatim and the check already finds each in the parent, so the rows it depends on are known.

## Evidence
From the team's research of 2026-12-03, run over 109 commits of this repository (scripts/drift.ts and git history): 8 commits where Approval was the only changed line of a document, 83 such rewrites in all. PR #18 (bee7cbb, D-38 to D-41) touched 27 files, 20 of them pure Approval rewrites. Four of the 8 commits (cde7b62, aa62b72, ac9e456, 5062745) changed the normalizer and re-hashed everything, a separate cause. Fan-in of `rests on` records: PRD 16, FRD-08 15, FRD-03 12, FRD-02 7, FRD-04 5. Not measured: how many of those suspects were needed; that needs each parent change replayed against each child's quoted rows. D-38 to D-41 are about who approves, computed built status and skipping built specs; none narrows what makes a child suspect.

## Decision
Open: for the owner. The guarantee to keep: a child never rests on a changed row unseen.
- A (recommended): a spec's record stores a hash of the parent rows it quotes, found by the lookup the quote check already uses, not of the whole parent. Suspect only when a quoted row changed or vanished. Widen the set to the RULE and FR ids those rows cite, so a changed rule still trips the child. Cost: a new record format, a migrate step and a format bump. Non-spec children stay whole-file.
- B: additive changes never make a child suspect. Needs the old row set, which the record does not hold; an added row can narrow a quoted one unseen. Breaks the guarantee; not recommended.
- C: leave the Summary out of the fingerprint. Cheap, but helps only prose edits, not the case above, and a Summary can carry meaning.
- D: a batch `clear --all` with one owner OK. Fewer keystrokes, same number of suspects; the owner's merge of the pull request (D-38) already is that one OK. A convenience only.
- E: a normalizer change re-hashes every document. Keep the old-form fallback of `same` for each such change; no new work.

Question for the owner: do TP, UX and FRD-on-PRD children also need narrowing? A does not touch them, and the PRD has the largest fan-in.

Related: [REQ-41](REQ-41-trace-pass-with-untested-examples.md), whose FRD change was the trigger.
