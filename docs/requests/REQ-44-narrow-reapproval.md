# REQ-44: Re-approve only what a change touches

Status: Accepted

## Summary

A small change to a document often makes many documents ask for re-approval, because the fingerprint of a parent covers its whole body and every child records it. Accepted: a row-level fingerprint for specs, widened to the rules their rows cite, as the trigger of a semantic impact check. An agent compares the old and new row against what the spec builds, and the owner confirms. Scoped to specs first.

Last change: 2026-12-03, accepted by the owner with option A and the impact check (D-49)

## Who asked and when
The owner, 2026-12-03, in the session that built REQ-41, after adding rows to FRD-01 made an approved spec suspect.

## What they said
> (Paraphrased.) A small change should not ask me to approve so many documents again. This needs to improve. Then, on option A: what matters is whether the documents still fit together logically, not whether a letter changed.

## The problem behind it
Drift fingerprints a document's whole normalized body; only the Status, Approval, Links and Last change lines are left out. A child records the fingerprint of its parent, so any edit to the parent makes every child suspect. The owner's case: SPEC-01-1 quotes only EX-33 and EX-34 of FRD-01, yet adding EX-35 to EX-41 and FR-CHAIN-01-19 to 21 to that FRD made it suspect. A spec already quotes its rows verbatim and the check already finds each in the parent, so the rows it depends on are known.

## Evidence
From the team's research of 2026-12-03, run over 109 commits of this repository (scripts/drift.ts and git history): 8 commits where Approval was the only changed line of a document, 83 such rewrites in all. PR #18 (bee7cbb, D-38 to D-41) touched 27 files, 20 of them pure Approval rewrites. Four of the 8 commits (cde7b62, aa62b72, ac9e456, 5062745) changed the normalizer and re-hashed everything, a separate cause. Fan-in of `rests on` records: PRD 16, FRD-08 15, FRD-03 12, FRD-02 7, FRD-04 5. Not measured: how many of those suspects were needed. D-38 to D-41 are about who approves, computed built status and skipping built specs; none narrows what makes a child suspect.

## Prior art
Each tool tracks one item, not the whole document, and leaves the final call to a person, as LD-2 does.
- Doorstop: a per-item stamp stored on the link; the link is suspect when it differs from the parent's current stamp, and `Item.clear` re-stamps it. https://github.com/doorstop-dev/doorstop/blob/develop/doorstop/core/item.py (source; its review and clear command pages were not found).
- IBM DOORS: only attributes marked "Affects Link Validity" change a link's status, and a person sets it Valid or Invalid. https://www.ibm.com/docs/SSYMRC_7.2/com.ibm.jazz.vvc.doc/topics/c_linkval.html
- Jama: an administrator chooses the fields that make a link suspect; a person clears one link or all with Clear or Clear All. https://help.jamasoftware.com/en/manage-content/coverage-and-traceability/relationships/clear-suspect-links.html

## Decision
Accepted, owner 2026-12-03, D-49. Guarantee kept: a child never rests on a changed row unseen.
- LD-1: option A, scoped to specs first. A spec's record stores a hash of the parent rows it quotes, found by the lookup the quote check already uses, and of the RULE and FR ids those rows cite. It is suspect only when one changed or vanished. A new record format, a migrate step and a format bump. FRD-on-PRD, TP and UX children stay whole-file until measured.
- LD-2: the semantic impact check. The row hash is only the trigger. When a quoted row or a cited rule changes, an agent compares the old and new text with what the spec builds and reports "still fits", with the reason, or "does not fit", naming what in the spec no longer matches. The owner confirms: "still fits" leads to a clear, "does not fit" to a spec fix. A change of wording or format that does not change the meaning, such as whitespace or a typo, is reported "still fits" for a one-line OK.
- Not chosen. B, additive changes never make a child suspect: no tool does it, and A gives its benefit without its blind spot, an added row that narrows a quoted one unseen. C, the Summary out of the fingerprint: does not help the case above. D, a batch `clear --all`: the owner's merge (D-38) already is that OK. E, a normalizer change re-hashes everything: keep the old-form fallback of `same`.

Build order: after REQ-38. Related: [REQ-41](REQ-41-trace-pass-with-untested-examples.md), whose FRD change was the trigger.
