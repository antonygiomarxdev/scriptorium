---
name: tp
description: Write or check a Technical Proposal. The cross-cutting TP (docs/tp/TP.md) comes once the FRDs of the release being built are approved; then one TP per FRD (docs/<slice>/tp/TP-NN-name.md) comparing options. An ADR only for an architecturally significant decision. Use when moving from requirements to how they are built.
argument-hint: [cross | <slice> <FRD number NN>]
---

# Technical Proposal

Never overwrite an existing file. If it exists, read it and edit it in place; copy a template only to a path that does not exist yet.

Arguments: `$ARGUMENTS`. Empty or `cross` means the cross-cutting TP. Otherwise a slice and an FRD number.

## What it rests on

- Cross-cutting TP: every FRD of the release being built approved, in every slice (D-79). Ask the owner which FRDs that release holds when no document says it; a product with one release holds them all. Run `bun "${CLAUDE_PLUGIN_ROOT}/scripts/check.ts" status .`; if an FRD of that release is a draft, or a later one is not written yet, stop and say which. Every other FRD is written, at least as a draft: read it before you choose, because a choice that is hard to undo must also hold for what comes later. Worked example: `${CLAUDE_PLUGIN_ROOT}/examples/larder/docs/tp/TP.md`.
- TP per FRD: that FRD (and its UX, if the interface changes) and the cross-cutting TP approved. Copy `${CLAUDE_PLUGIN_ROOT}/templates/TP.md` to `docs/<slice>/tp/TP-NN-name.md`, same name as the FRD. If the cross-cutting TP read this FRD as a draft, read the cross-cutting TP against it first. A choice that no longer holds is changed there, and the cross-cutting TP goes back to the owner before you go on. Worked example: `${CLAUDE_PLUGIN_ROOT}/examples/larder/docs/pickups/tp/`.

Status checks a TP only against its FRD. It does not yet check that the cross-cutting TP is approved, or that the ADRs a TP names are accepted. The owner confirms both; look at them yourself before you go on.

## How to write each section

- **Context**: what exists, which FR ids the FRD asks for, constraints, and facts with sources. Cite ids; never copy FRD text. The cross-cutting TP also says which FRDs were approved when it was written and which it read as drafts. That sentence is true of its day: leave it as it is when one of them is approved later. The TP of such an FRD says whether every choice of the cross-cutting TP still held, or which one changed.
- **Decisions**: one `### TD-n: <question>` each, at least two options, each with cost and risk as a number or a failure case. Bad: "Option B is complex." Good: "Option B needs a second process, so a crash loses up to 30 s of bookings." Then `Chosen: <option>, because <reason>. ADR: ADR-NNN` or `ADR: none: <reason>`.
- **ADR only when architecturally significant** (D-13): hard to reverse, shared by several slices, or it changes a quality attribute. Choosing a date library is `none: not architecturally significant`. Choosing where bookings are stored is an ADR: copy `${CLAUDE_PLUGIN_ROOT}/templates/ADR.md` to `docs/adr/ADR-NNN-name.md` (three digits), and the TP names it.
- **Architecture**: a Mermaid diagram and the parts; see [diagrams](../scriptorium/diagrams.md).
- **Information**: what is stored, where, in what shape.
- **Interfaces and contracts**: what each part offers the others, and the contract test for each changed interface.
- **Threat model**: assets, who could attack, how, what stops it, what is accepted.
- **Testing**: how FRD ids become tests first; which gates run; mutation scope.
- **Risks**: each with an owner or a mitigation.

## Review

A reviewer goes through "Reviewing a TP or ADR" in the `scriptorium` skill: hand-rolled code where a maintained library exists, alternatives rejected without a concrete reason, hidden single-user assumptions, numbers with no reason, out-of-date facts about tools.

## Summary (D-24)

`## Summary` sits in the first 20 lines: the technical choices and why, five lines at most, ending with `Last change: YYYY-MM-DD, <what>`. Rewrite it whenever anything below changes in a way that matters.

## Open questions block approval

Every point the owner has not settled becomes a Q-n in the Open questions section. A document with a Q-n is a draft. For each Q-n ask the owner, one question at a time, with your recommendation, and offer a choice: open a grilling session now (you ask, they answer, you record), or wait for the person who knows. Write each answer into the document and in `docs/DECISIONS.md` the same day, then delete the Q-n.

## Finish

**Review before the owner is asked.** Before you ask the owner to approve a document, a fresh reader that knows nothing of this conversation tries it. This is for PRODUCT, a PRD, an FRD, a UX document, a TP or a spec that passes its checks; a request or an ADR is not reviewed.

1. Run `bun "${CLAUDE_PLUGIN_ROOT}/scripts/check.ts" review-doc <document>`. Allow it 10 minutes, since a shell may stop a command after 2. It exits 0 when it finds no gap. If it says "nothing changed since the last approval", the document needs no review.
2. If it lists gaps, close in the document each one marked MUST. Look for the answer in the documents it rests on, in the code or in another source. Only when none of them settles it, ask the owner, one question at a time, each with your recommendation, and write the answer in the document.
3. Run `review-doc` again, until it exits 0 or prints "reviews in a row list a gap". If it prints that line, stop and tell the owner what it says.

If it says "reviewModel is not set in the project configuration", ask the owner which model reviews the documents, and recommend `claude-sonnet-5-6`. Write the full model id in `.scriptorium/config.json` as `"reviewModel": "<model>"` and keep the other keys. If the edit hook refuses that file, never go around it: write a request (`/scriptorium:request`) with a line of its own that says `Short path: .scriptorium/config.json`, and edit the file once the owner has accepted the request. Then run `review-doc` again.

When you commit the document, commit its review record with it: the file that `review-doc` wrote under `docs/reviews/`.

Run the checks, show the owner the output and any Q-n left, then stop. Only the owner approves; you never write `Status: Approved` yourself. When the owner approves, update `Last change:`, then run `bun "${CLAUDE_PLUGIN_ROOT}/scripts/check.ts" approve <this document>`. It writes the status line and the Approval record; never write them by hand. A later check that says `suspect` or `body changed since approval` goes back to the owner: they approve again, or run `check.ts clear <document>` when only a parent changed.

## Checks

```bash
bun "${CLAUDE_PLUGIN_ROOT}/scripts/check.ts" tp docs/tp/TP.md docs/adr
bun "${CLAUDE_PLUGIN_ROOT}/scripts/check.ts" tp docs/<slice>/tp/TP-NN-name.md docs/adr
bun "${CLAUDE_PLUGIN_ROOT}/scripts/check.ts" summary <file>
bun "${CLAUDE_PLUGIN_ROOT}/scripts/lint-docs.ts" .
```

Then go on with `/scriptorium:spec`.
