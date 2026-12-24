---
name: status
description: Show every Scriptorium chain document in the project with its status, and fail on an approval that rests on a draft or on an approved document that still has an open question. Use to see what is next or waiting for the owner.
---

# Chain status

```bash
bun "${CLAUDE_PLUGIN_ROOT}/scripts/check.ts" status .
```

It lists PRODUCT, requests, every slice's PRD, FRDs, UX, TPs and specs under `docs/<slice>/`, the cross-cutting TP and the ADRs. Reserved folders (`requests`, `tp`, `adr`, `retro`, `decisions`, `research`) are not slices.

**Review before the owner is asked.** Before you ask the owner to approve a document, a fresh reader that knows nothing of this conversation tries it. This is for PRODUCT, a PRD, an FRD, a UX document, a TP or a spec that passes its checks; a request or an ADR is not reviewed.

1. Run `bun "${CLAUDE_PLUGIN_ROOT}/scripts/check.ts" review-doc <document>`. Allow it 10 minutes, since a shell may stop a command after 2. It exits 0 when it finds no gap. If it says "nothing changed since the last approval", the document needs no review.
2. If it lists gaps, close in the document each one marked MUST. Look for the answer in the documents it rests on, in the code or in another source. Only when none of them settles it, ask the owner, one question at a time, each with your recommendation, and write the answer in the document.
3. Run `review-doc` again, until it exits 0 or prints "reviews in a row list a gap". If it prints that line, stop and tell the owner what it says.

If it says "reviewModel is not set in the project configuration", ask the owner which model reviews the documents, and recommend `claude-sonnet-5-6`. Write the full model id in `.scriptorium/config.json` as `"reviewModel": "<model>"` and keep the other keys. If the edit hook refuses that file, never go around it: write a request (`/scriptorium:request`) with a line of its own that says `Short path: .scriptorium/config.json`, and edit the file once the owner has accepted the request. Then run `review-doc` again.

When you commit the document, commit its review record with it: the file that `review-doc` wrote under `docs/reviews/`.

`review-doc` also runs the done command of a spec that is not built yet, and exits 1 with "the done command already passes" when it does. Some specs may pass before the work. Before its review, give each of these the line `Stays green: <reason>`, above its first `## ` heading: a refactor; an operations spec; a spec whose work existed before its first recorded approval; a spec whose work is done and that quotes a row no test tags, such as a waived one. Any other spec needs a done command that fails until the work is done.

This is for a draft you are about to send to the owner, for a document that a `drifted:` line calls "edited after approval", and for an approved one with no Approval record, before it goes to the owner. Closing the gaps that the review lists is not the fix that the text below leaves to the owner.

Show the table. Then name the next step: the first draft whose base document is approved, and the skill that writes it (`/scriptorium:prd`, `/scriptorium:frd`, `/scriptorium:tp`, `/scriptorium:spec`). Read every Q-n in the Open questions of the draft you name: the owner must close them before it can be approved.

On `FAIL`, explain each failure. An approved document must rest on an approved one (PRD on PRODUCT, FRD on its PRD, UX and TP on their FRD, spec on the document its `Rests on:` line names, ADR on the TP that cites it), and an approved document has no Q-n left in its Open questions. A line `drifted:` means an approved document no longer matches its Approval record: "suspect" means a document it rests on changed, "edited after approval" means its own body did. Do not fix either yourself: the document goes back to the owner, who approves it again or runs `check.ts clear <document>` when only a parent changed. A document with `Status: Superseded by <path> (YYYY-MM-DD)` was replaced: status lists it, drift and trace skip it, and an approved document still resting on it fails until it rests on the replacement. Whether a spec is done is not a status line: `check.ts done <spec>` runs its Done when command. A `WARN` line names an approved document with no Approval record; offer to record one only if the owner confirms the document is still as approved.

A `drifted:` line that names a row (`suspect, ../frd/FRD-01-x.md#EX-1 changed`) means a spec whose recorded row changed. Read what changed before you hand it back: run `drift.ts changes <spec>` (`bun "${CLAUDE_PLUGIN_ROOT}/scripts/drift.ts" changes <spec>`), which prints each changed row with its old and new text. Compare each with what the spec builds, and say "still fits" with the reason, or "does not fit" naming what in the spec no longer matches. A change of spacing or a typo is "still fits" in one line. Then the owner decides: they clear the spec or have it fixed. You do neither on your own, and nothing of your answer is stored: say it in the pull request.
