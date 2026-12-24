# REQ-68: The cross-cutting TP waits only for the release being built

Status: Accepted

## Summary
The TP skill asks for every FRD of every slice to be approved before the cross-cutting TP is written, so a product planned in several releases must review and approve all of them before it builds the first. The ask: only the FRDs of the release being built must be approved. The later ones exist as drafts, the TP names them, and each one is read against the TP when its turn comes.

Last change: 2026-12-24, opened and accepted by the owner (D-79)

## Who asked and when
A session that works on another project that adopts the chain, 2026-12-24. The owner accepted it the same day.

## What they said
The FRDs of the first release are approved now, and the others are reviewed right before their release is built, because they will change until then. (Paraphrased.)

## The problem behind it
The rule assumes that the whole product is one release. Reviewing an FRD months before it is built pays for a reading that must be repeated when the FRD changes, and it keeps the first release waiting. The rule still protects something real: a choice that is hard to undo, such as where the data is stored, taken without looking at what comes later.

## Evidence
- One project with several releases planned stopped at this rule. How many others would: unknown.
- That session reports about 0.76 USD for each reading of an FRD.
- The rule is one sentence in the TP skill, from its first version (2026-11-19). No owner decision asks for it and no check looks at it: in a copy of the example project, with one FRD in draft and the cross-cutting TP approved, `check.ts status` prints PASS.

## Decision
Accepted, by the short path: words in the TP skill, in the table of the `scriptorium` skill and in the TP template. No check changes.
- **When it can be written.** The cross-cutting TP needs approved every FRD of the release being built. Which ones those are, a document says it or the owner answers it. Every other FRD is written, at least as a draft, and is read before the choices are made.
- **What it says.** Its Context says which FRDs it was settled with and which were read as drafts. That sentence tells what was true on that day, so it is not edited when a later FRD is approved.
- **When a later FRD is approved.** Before its own TP is written, the cross-cutting TP is read against it. A choice that no longer holds is changed, and the cross-cutting TP goes back to the owner. The TP of that FRD says in its Context which of the two happened.
- A product with one release sees no difference.

Done when the three files say this and a test finds the rule in the TP skill.

Short path: skills/tp/SKILL.md
Short path: skills/scriptorium/SKILL.md
Short path: templates/TP.md
