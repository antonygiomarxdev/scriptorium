---
name: adopt
description: Migrate a project that already has its own product or design documents (PRDs, requirements, RFCs, design docs, ADRs, specs, tickets in markdown) to the Scriptorium chain under docs/<slice>/. Reads and maps what exists, proposes a plan, and changes nothing until the owner approves it. Use instead of /scriptorium:init when the project already has documents.
argument-hint: [path to the existing docs, default: whole repo]
---

# Adopt Scriptorium in an existing project

Never overwrite or delete an existing file. Content that does not fit a template goes to that document's Open questions, never away. Do not move or restructure code.

The migrated documents follow the newest format: before writing any, run `bun "${CLAUDE_PLUGIN_ROOT}/scripts/cli.ts" install`, which pins it in `.scriptorium/config.json` and installs the git hook. A project already on the chain at an older format is not adopted again: use `/scriptorium:migrate`.

Right after `install`, and before `docs/PRODUCT.md` exists, name the model that reviews the documents; once that file exists, the edit hook refuses changes to `.scriptorium/config.json`. Ask the owner which model, and recommend `claude-sonnet-5-6`. Write its full model id, because a short name opens an older model. If `.scriptorium/config.json` exists and `docs/PRODUCT.md` does not, add the key `"reviewModel": "<model>"` and keep the other keys. If there is no such file, because `install` writes none where `docs/` already exists, create it in one edit as `{ "format": <newest>, "reviewModel": "<model>" }`, where `<newest>` is the number of `NEWEST` in `${CLAUDE_PLUGIN_ROOT}/scripts/format.ts`. If `.scriptorium/config.json` and `docs/PRODUCT.md` both exist already, follow "Review before the owner is asked" below: it changes the file through an accepted request.

If the project already has ADRs, set their cutoff in that same edit, with the key and the number that section 2 gives: after `docs/PRODUCT.md` exists, the edit hook refuses a second edit.

The target layout, from `${CLAUDE_PLUGIN_ROOT}/templates/`:

```text
docs/PRODUCT.md  GLOSSARY.md  INVARIANTS.md  CROSS-CUTTING.md  CHECKS.md  DECISIONS.md
docs/requests/REQ-n-name.md      docs/tp/TP.md      docs/adr/ADR-NNN-name.md      docs/metrics/rework.md
docs/<slice>/PRD.md  frd/FRD-NN-name.md  ux/UX-NN-name.md  tp/TP-NN-name.md  specs/SPEC-NN-k-name.md
```

## 1. Safe start

1. `git status` must be clean. If not, stop and ask the owner to commit or stash.
2. Create a branch: `git switch -c scriptorium-adopt`. All changes stay there until the owner merges.
3. Check that `bun --version` answers. The checks need Bun.

## 2. Inventory (read only)

Search `$ARGUMENTS` (the whole repo if empty) for process documents: `docs/`, `doc/`, `specs/`, `rfcs/`, `adr/`, `design/`, `.github/`, and any markdown with "requirement", "PRD", "spec", "RFC", "ADR", "design", "user story", "acceptance". Skip `node_modules`, build output and vendored code. Read each one.

Draw the system as the code does it before moving any document; see [diagrams](../scriptorium/diagrams.md) ("Draw before you build").

Map every document to one chain step, using the templates as the target shape:

| Existing | Usually becomes |
|---|---|
| Vision, one-pager, README "why" | PRODUCT |
| Customer or stakeholder asks, feedback notes | REQ-n in `docs/requests/` |
| PRD, requirements, epics | PRD per slice |
| User stories, feature docs, tickets with acceptance criteria | FRD (behavior rows, rules with examples) |
| Wireframes, flow and screen notes | UX per FRD |
| Design doc, RFC, architecture | TP (cross-cutting, or per FRD) |
| ADR, decision log entries | ADR (architecturally significant only), or D-n / L-n in DECISIONS |
| Term lists, naming rules | GLOSSARY |
| Rules that must always hold, lint or CI rules | INVARIANTS, CROSS-CUTTING, CHECKS |
| Implementation plan, task breakdown | Spec |

Existing ADRs are kept as they are: do not rename or rewrite an accepted ADR. Both `ADR-NNNN-name.md` and `NNNN-name.md` are read. In `.scriptorium/config.json`, set `"legacyAdrsThrough"` to the highest existing ADR number. ADRs at or below it are not held to the ADR template or line cap (FRD-08). New ADRs are written as `ADR-NNNN-name.md` from the template.

A verbatim export of another tool (a wiki, a ticket tracker) that must stay as it was goes to `archive/<tool>/` at the repo root, outside `docs/`: it is not linted, not read by agents by default, and never edited. The chain document that absorbed it links to it on a `Source:` line, so where its content came from stays one click away.

Decide the slices with the owner. Each slice is a folder `docs/<slice>/`, whatever the code layout: in a monorepo, one slice per app or package that has its own users or behavior (`apps/`, `packages/`, backend, web, mobile). Propose a slice list with a short id each (the SLICE_ID in R-SLICE-n) and ask. Do not use reserved names: `requests`, `tp`, `adr`, `retro`, `decisions`, `research`.

## 3. Map from code, only if offered and accepted

Where a slice has behavior with no PRD or FRD, offer (never force) to read the code and write draft documents from it. If the owner says yes:

- Write draft FRDs and PRD requirements for what the code does. Mark each one *inferred* in its Open questions (Q-n) and keep it `Status: Draft`.
- Write the gap report: what the documents or the owner say against what the code does, one row each (document says, code does, which is right?). Never resolve a gap yourself; each row is a question for the owner.
- Never invent a requirement that neither a document nor the code supports.

## 4. Plan, then stop

Write `docs/scriptorium-adoption.md` with:

- One row per existing document: source path, target path, chain step, what is missing for the check (sections, ids, links, summary, status line), and the action: `git mv` and edit, rewrite into the template, split, merge, or keep outside the chain.
- The gaps: chain steps with no document, and the code-versus-document gap report if section 3 ran.
- Technology named in PRD or FRD material: where it moves in the TP.
- The questions only the owner can answer, each with your recommendation.

Show the plan and stop. Nothing is moved or edited until the owner approves it.

## 5. Migrate, step by step in chain order

PRODUCT (with GLOSSARY, INVARIANTS, CROSS-CUTTING, CHECKS when material exists), requests, then each PRD, FRDs, UX, TP and ADRs, then specs. For each document:

1. `git mv` it to the target path, so history follows. In the same first edit, write its status line (see section 6: `Status: Draft`; a request `Status: Open`; an ADR `## Status` then `Proposed`), so the checks and hooks see a valid document from the start. Then edit it into the template's sections. Keep the original wording; add, do not paraphrase away. Write the `## Summary` (five lines at most, ending with `Last change: YYYY-MM-DD, <what>`).
2. Give ids without changing meaning: `UC-n`, `R-SLICE-n`, FRD behavior rows `FR-SLICE-NN-n` in EARS form, `RULE-n` and `EX-n`, `TD-n`, `ADR-NNN`.
3. Put every open point in Open questions as Q-n.
4. Run the step's check and fix structure until it passes:

```bash
bun "${CLAUDE_PLUGIN_ROOT}/scripts/check.ts" prd docs/<slice>/PRD.md <SLICE_ID>
bun "${CLAUDE_PLUGIN_ROOT}/scripts/check.ts" frd docs/<slice> <SLICE_ID>
bun "${CLAUDE_PLUGIN_ROOT}/scripts/check.ts" ux docs/<slice>
bun "${CLAUDE_PLUGIN_ROOT}/scripts/check.ts" tp docs/tp/TP.md docs/adr
bun "${CLAUDE_PLUGIN_ROOT}/scripts/check.ts" spec docs/<slice>/specs/SPEC-NN-k-name.md
bun "${CLAUDE_PLUGIN_ROOT}/scripts/check.ts" summary <document>
```

5. Record each mapping call you made in `docs/DECISIONS.md` as L-n.

## 6. Status lines

**Review before the owner is asked.** Before you ask the owner to approve a document, a fresh reader that knows nothing of this conversation tries it. This is for PRODUCT, a PRD, an FRD, a UX document, a TP or a spec that passes its checks; a request or an ADR is not reviewed.

1. Run `bun "${CLAUDE_PLUGIN_ROOT}/scripts/check.ts" review-doc <document>`. Allow it 10 minutes, since a shell may stop a command after 2. It exits 0 when it finds no gap. If it says "nothing changed since the last approval", the document needs no review.
2. If it lists gaps, close in the document each one marked MUST. Look for the answer in the documents it rests on, in the code or in another source. Only when none of them settles it, ask the owner, one question at a time, each with your recommendation, and write the answer in the document.
3. Run `review-doc` again, until it exits 0 or prints "reviews in a row list a gap". If it prints that line, stop and tell the owner what it says.

If it says "reviewModel is not set in the project configuration", ask the owner which model reviews the documents, and recommend `claude-sonnet-5-6`. Write the full model id in `.scriptorium/config.json` as `"reviewModel": "<model>"` and keep the other keys. If the edit hook refuses that file, never go around it: write a request (`/scriptorium:request`) with a line of its own that says `Short path: .scriptorium/config.json`, and edit the file once the owner has accepted the request. Then run `review-doc` again.

When you commit the document, commit its review record with it: the file that `review-doc` wrote under `docs/reviews/`.

`review-doc` also runs the done command of a spec that is not built yet, and exits 1 with "the done command already passes" when it does. Some specs may pass before the work. Before its review, give each of these the line `Stays green: <reason>`, above its first `## ` heading: a refactor; an operations spec; a spec whose work existed before its first recorded approval; a spec whose work is done and that quotes a row no test tags, such as a waived one. Any other spec needs a done command that fails until the work is done.

Review every migrated document this way, parents first, before you ask which ones were approved; one approved in the old process is reviewed too. Where a document and the code disagree, the code does not settle which is right: that gap is a question for the owner, as section 3 says.

Every document starts as `Status: Draft`, except a request (`Status: Open`) and an ADR (`## Status` then `Proposed`). Never mark one approved yourself. Ask the owner which ones were already approved, accepted or rejected in the old process; for each one the owner confirms, run `bun "${CLAUDE_PLUGIN_ROOT}/scripts/check.ts" approve <document> --date YYYY-MM-DD` with the date the owner gives, parents first. It writes the status line and the Approval record; never write them by hand. A document the owner does not confirm stays a draft. A request is set by hand to `Accepted`, `Rejected` or `Merged into REQ-m`, and an ADR to `Accepted`, `Superseded` or `Rejected`; neither has an Approval record. A document can be approved only if the one it rests on is, and only with no Q-n left. Then:

```bash
bun "${CLAUDE_PLUGIN_ROOT}/scripts/check.ts" status .
```

## 7. Report

Moved, rewritten, kept outside the chain, still failing, inferred requirements waiting for the owner, the gap report, and the `status` output. Do not commit unless the owner asks; if asked, one commit per chain step. Remove `docs/scriptorium-adoption.md` once the owner merges.
