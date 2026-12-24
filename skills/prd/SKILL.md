---
name: prd
description: Write or check the PRD of one slice (docs/<slice>/PRD.md), with requirements R-SLICE-n that cite PRODUCT use cases and principles. Use after PRODUCT is approved and a request is accepted into a new slice.
argument-hint: <slice folder name> <SLICE_ID>
---

# PRD for one slice

Never overwrite an existing file. If it exists, read it and edit it in place; copy a template only to a path that does not exist yet.

Arguments: slice `$0`, slice ID `$1` (uppercase, for example `PICKUPS`). Ask for them if missing. The folder must not be a reserved name (`requests`, `tp`, `adr`, `retro`, `decisions`, `research`).

1. `docs/PRODUCT.md` must be approved. If it is a draft, stop and say so.
2. If `docs/$0/PRD.md` does not exist, copy `${CLAUDE_PLUGIN_ROOT}/templates/PRD.md` there. Worked example: `${CLAUDE_PLUGIN_ROOT}/examples/larder/docs/pickups/PRD.md`.
3. Fill it, then run the checks below and fix every failure.
4. Have an independent reviewer read the PRD against PRODUCT. A passing check sees structure only.

## How to write each section

- **Why**: the REQ-n it answers. No request, no PRD.
- **Use cases**: UC-n from PRODUCT, by id. Do not restate them.
- **Requirements**: `**R-$1-n.**`, one testable requirement each, at least three. Test: could someone write a pass or fail check for it without asking you? Bad: "Booking is easy." Good: "**R-PICKUPS-2.** A family can book one pickup slot per week."
- **Principles honored**: "principle N" and how it shapes this slice. Do not restate the principle.
- **Non-goals**: what this slice deliberately does not do. Fails when empty: every slice excludes something.
- **Dependencies**: other slices or outside systems, by name.
- **Success criteria**: measurable, checked after release. Bad: "families are happier". Good: "missed pickups fall below 10% within two months".
- **No technology**: no database, language, protocol or file format. "Stores records in SQLite" belongs in the TP; "keeps a record of each booking" belongs here.

## Summary (D-24)

`## Summary` sits in the first 20 lines: what the slice must do and why, five lines at most, ending with `Last change: YYYY-MM-DD, <what>`. Rewrite it whenever anything below changes in a way that matters. Agents often read only this part, so it must stand alone.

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
bun "${CLAUDE_PLUGIN_ROOT}/scripts/check.ts" prd docs/$0/PRD.md $1
bun "${CLAUDE_PLUGIN_ROOT}/scripts/check.ts" summary docs/$0/PRD.md
bun "${CLAUDE_PLUGIN_ROOT}/scripts/lint-docs.ts" .
```

Then go on with `/scriptorium:frd`, one feature at a time.

Diagrams: when one shows faster than text, follow [diagrams](../scriptorium/diagrams.md); in this document it is optional.
