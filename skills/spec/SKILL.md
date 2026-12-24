---
name: spec
description: Write or check small specs (docs/<folder>/specs/SPEC-NN-k-name.md), each one agent run that a small model finishes from start to end - the rows it builds quoted from its parent, at most 3 files, tests first, one done command. Splits an FRD or TP into several specs. Decides nothing new. Use after a TP is approved, and for fixes, CI, configuration and chores through /scriptorium:fix and /scriptorium:ops.
argument-hint: <folder> <NN> [parent document]
---

# Small specs (REQ-1, L-15)

Never overwrite an existing file. If it exists, read it and edit it in place; copy a template only to a path that does not exist yet.

A spec is what an agent is handed, and the only thing it reads. No brief: a brief retold by the lead loses meaning, sets the wrong goal and goes stale. A spec quotes its rows verbatim, the check proves the quote, and drift marks it suspect when its parent changes.

## 1. Check the parent

Arguments: folder `$0` (a slice, or any folder under `docs/` such as `ci`), number `$1`, and the parent when it is not the TP `docs/$0/tp/TP-$1-*.md`. The parent must be approved (an FRD, a TP, an ADR), accepted (a request), or a registry (`docs/CHECKS.md`, `docs/INVARIANTS.md`, `docs/CROSS-CUTTING.md`). If not, stop and say which.

## 2. Split

List every id the parent defines that this work must build (EX, DT, ST, INV for an FRD; FR or a decision for a TP; a CHECK-n, INV-n or CC-n row). Group them into runs, in dependency order:

- One run builds one thing a test can prove alone: a pure rule, one write, one screen state, one CI job.
- At most 3 files per run; test files do not count.
- The spec, rows included, fits in 80 lines.
- The specs of one parent together cover every id; `check.ts trace` proves it on the tests.

A spec is a thin vertical slice: it can be shown alone, and it fits one fresh context.

A refactor that makes the change easy is a spec of its own and comes first.

Each spec names what blocks it on a `Blocked by:` header line: `none`, or the earlier specs of the folder that must be built first. The lead copies the unbuilt ones into the blockers of the task pile (`check.ts blockers <folder>`).

A strong model splits; a small model runs each spec. If a run does not fit, split it again. Never give a small agent more context instead.

## 3. Write each spec

On code that exists, draw today and proposed first and read the gaps; see [diagrams](../scriptorium/diagrams.md) ("Draw before you build"). Existing nodes are what Reuses names.

Copy `${CLAUDE_PLUGIN_ROOT}/templates/SPEC.md` to `docs/$0/specs/SPEC-$1-<k>-<name>.md`, k = 1, 2, 3 in build order. Worked example: `${CLAUDE_PLUGIN_ROOT}/examples/larder/docs/pickups/specs/`.

- **Rests on**: the relative path of the parent.
- **Rows**: print them, never retype them:
  ```bash
  bun "${CLAUDE_PLUGIN_ROOT}/scripts/check.ts" excerpt docs/$0/frd/FRD-$1-<name>.md EX-4 EX-5 INV-1
  ```
  Rows from a document other than the parent (the FRD under a TP) go under a `Quoted from:` line.
- **Reuses**: before writing Files, search the code for what already does the job: a helper, a check, a pattern, a spec that did the same. List each as `path` `name`, the precedent as "Precedent: SPEC-...md", or write "Nothing to reuse:" with the reason. The check fails a path or name that does not exist (FRD-05, a format 3 rule). New code that repeats existing code fails review as cause C-13.
- **Files**: each path created or changed, at most 3. A file no row needs does not belong (L-13). Every clause in a row's "Holds" column needs a row in Rows that tests it; a clause with none is the second most frequent cause in `docs/metrics/rework.md`.
- **Tests first**: exactly the ids in Rows. Bad: "tests for booking". Good: "EX-4, EX-5, INV-1, written before the code, without it in view".
- **Build**: the code that makes them pass, with exact signatures.
- **Done when**: one command in backticks. Bad: "works". Good: `bun test test/book.test.ts`.
- **Out of scope**: what the next spec builds.

## Tests are written first, blind (L-8)

The tests come from the rows, without the implementation in view. Every test asserts something and carries `covers: <slice>/FRD-NN/<ID>`. A surviving mutant is a missing test. Property tests for each INV-n.

A test's expected value comes from a known literal or the FRD example, never from the code the test checks, nor from a copy of it: a computed expected value passes by construction, so the spec and its review refuse it.

## A spec decides nothing new

A missing decision goes back to the TP, and to an ADR when significant. `### TD-` or `- **Option` lines fail. No `TBD` or `TODO`.

## Handing it over

Give the agent the path of one approved spec, nothing else. It reports the output of the done command; whoever handed it over runs the command again. A question goes back as a Q-n in the spec, and the spec waits. `check.ts done <spec>` runs the command for an approved spec: that is what Done means.

## Open questions, approval

**Review before the owner is asked.** Before you ask the owner to approve a document, a fresh reader that knows nothing of this conversation tries it. This is for PRODUCT, a PRD, an FRD, a UX document, a TP or a spec that passes its checks; a request or an ADR is not reviewed.

1. Run `bun "${CLAUDE_PLUGIN_ROOT}/scripts/check.ts" review-doc <document>`. Allow it 10 minutes, since a shell may stop a command after 2. It exits 0 when it finds no gap. If it says "nothing changed since the last approval", the document needs no review.
2. If it lists gaps, close in the document each one marked MUST. Look for the answer in the documents it rests on, in the code or in another source. Only when none of them settles it, ask the owner, one question at a time, each with your recommendation, and write the answer in the document.
3. Run `review-doc` again, until it exits 0 or prints "reviews in a row list a gap". If it prints that line, stop and tell the owner what it says.

If it says "reviewModel is not set in the project configuration", ask the owner which model reviews the documents, and recommend `claude-sonnet-5-6`. Write the full model id in `.scriptorium/config.json` as `"reviewModel": "<model>"` and keep the other keys. If the edit hook refuses that file, never go around it: write a request (`/scriptorium:request`) with a line of its own that says `Short path: .scriptorium/config.json`, and edit the file once the owner has accepted the request. Then run `review-doc` again.

When you commit the document, commit its review record with it: the file that `review-doc` wrote under `docs/reviews/`.

`review-doc` also runs the done command of a spec that is not built yet, and exits 1 with "the done command already passes" when it does. Some specs may pass before the work. Before its review, give each of these the line `Stays green: <reason>`, above its first `## ` heading: a refactor; an operations spec; a spec whose work existed before its first recorded approval; a spec whose work is done and that quotes a row no test tags, such as a waived one. Any other spec needs a done command that fails until the work is done.

A gap that needs a new decision is closed first in the document that takes it, the TP or an ADR, as "A spec decides nothing new" says; then correct the spec.

A Q-n blocks approval: ask the owner, one question at a time, with your recommendation. Only the owner approves; then run `bun "${CLAUDE_PLUGIN_ROOT}/scripts/check.ts" approve <spec>`. A replaced spec gets `Status: Superseded by <relative path> (YYYY-MM-DD)`.

## Checks

```bash
bun "${CLAUDE_PLUGIN_ROOT}/scripts/check.ts" spec docs/$0/specs/SPEC-$1-<k>-<name>.md
bun "${CLAUDE_PLUGIN_ROOT}/scripts/check.ts" summary docs/$0/specs/SPEC-$1-<k>-<name>.md
bun "${CLAUDE_PLUGIN_ROOT}/scripts/lint-docs.ts" .
```

After approval, the work is reviewed with `/scriptorium:review`.
