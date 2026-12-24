---
name: ux
description: Write or check the UX document of one FRD (docs/<slice>/ux/UX-NN-name.md): flows, screens, states, the design-system components it reuses, changes or adds. Use after an FRD that touches the interface is approved, before its TP.
argument-hint: <slice folder name> <NN>
---

# UX for one FRD

Never overwrite an existing file. If it exists, read it and edit it in place; copy a template only to a path that does not exist yet.

Arguments: slice $0, FRD number $1 (two digits). Ask for them if missing.

1. `docs/$0/frd/FRD-$1-*.md` must exist and be approved. If it is a draft, stop and say so. An FRD that touches no interface needs no UX document.
2. Copy `${CLAUDE_PLUGIN_ROOT}/templates/UX.md` to `docs/$0/ux/UX-$1-name.md` (same name as the FRD). Worked example: `${CLAUDE_PLUGIN_ROOT}/examples/larder/docs/pickups/ux/`.
3. Fill it section by section (below), then run the checks and fix every failure.
4. Have an independent reviewer read it against the FRD.

## How to write each section

- **Flows**: one Mermaid flowchart per flow ([diagrams](../scriptorium/diagrams.md)). Every step that is a system response cites its FR id; every branch the owner's examples cover cites its EX id. Bad: a flow with no ids, which no check can trace. Good: "Book slot (FR-PICKUPS-01-1) -> full? yes -> waitlist (EX-4)".
- **Screens**: a table, one row per screen: its purpose and the FR ids it shows. A screen no FR needs is scope creep; an FR with no screen and no "n/a" is a gap.
- **States**: for each screen, empty, loading, error, partial and success, each with what the user sees. Bad: "shows an error". Good: "Error: the text 'We could not load the slots. Try again.' and a Retry button; the list keeps the last slots it had."
- **Design system**: a table of components and tokens: reused, changed or new, and where. Prefer reuse; every "new" needs a reason. Use token names, not raw colors or pixel values.
- **Accessibility and language**: reading order, focus order, contrast, and text length in each language of `docs/CROSS-CUTTING.md`. Bad: "accessible". Good: "Focus moves to the confirmation message after booking; the Spanish label is 30% longer and wraps to two lines."
- **No technology**: name no framework or library.

## Summary (D-24)

`## Summary` sits in the first 20 lines: what the user sees and does, and what changes in the interface, five lines at most, ending with `Last change: YYYY-MM-DD, <what>`. Rewrite it whenever anything below changes in a way that matters.

## Open questions block approval

Every point the owner has not settled becomes a Q-n. A document with a Q-n is a draft. For each Q-n ask the owner, one question at a time, with your recommendation, and offer a choice: open a grilling session now, or wait for the person who knows. Write each answer into the document and in `docs/DECISIONS.md`, then delete the Q-n.

## Finish

**Review before the owner is asked.** Before you ask the owner to approve a document, a fresh reader that knows nothing of this conversation tries it. This is for PRODUCT, a PRD, an FRD, a UX document, a TP or a spec that passes its checks; a request or an ADR is not reviewed.

1. Run `bun "${CLAUDE_PLUGIN_ROOT}/scripts/check.ts" review-doc <document>`. Allow it 10 minutes, since a shell may stop a command after 2. It exits 0 when it finds no gap. If it says "nothing changed since the last approval", the document needs no review.
2. If it lists gaps, close in the document each one marked MUST. Look for the answer in the documents it rests on, in the code or in another source. Only when none of them settles it, ask the owner, one question at a time, each with your recommendation, and write the answer in the document.
3. Run `review-doc` again, until it exits 0 or prints "reviews in a row list a gap". If it prints that line, stop and tell the owner what it says.

If it says "reviewModel is not set in the project configuration", ask the owner which model reviews the documents, and recommend `claude-sonnet-5-6`. Write the full model id in `.scriptorium/config.json` as `"reviewModel": "<model>"` and keep the other keys. If the edit hook refuses that file, never go around it: write a request (`/scriptorium:request`) with a line of its own that says `Short path: .scriptorium/config.json`, and edit the file once the owner has accepted the request. Then run `review-doc` again.

When you commit the document, commit its review record with it: the file that `review-doc` wrote under `docs/reviews/`.

Run the checks, show the owner the output and any Q-n left, then stop. Only the owner approves; you never write `Status: Approved` yourself. When the owner approves, update `Last change:`, then run `bun "${CLAUDE_PLUGIN_ROOT}/scripts/check.ts" approve <this document>`. It writes the status line and the Approval record; never write them by hand. A later check that says `suspect` or `body changed since approval` goes back to the owner: they approve again, or run `check.ts clear <document>` when only a parent changed. `check.ts history <document>` prints its commits from git.

## Checks

```bash
bun "${CLAUDE_PLUGIN_ROOT}/scripts/check.ts" ux docs/$0
bun "${CLAUDE_PLUGIN_ROOT}/scripts/check.ts" summary docs/$0/ux/UX-$1-name.md
bun "${CLAUDE_PLUGIN_ROOT}/scripts/lint-docs.ts" .
```

Then go on with `/scriptorium:tp`.
