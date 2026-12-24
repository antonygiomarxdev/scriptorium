---
name: migrate
description: Move a project to the next Scriptorium format - run the migrate dry run, make the mechanical rewrites, do the parts that need judgment (splitting a spec into small specs), and move the pin in .scriptorium/config.json only when the next format passes. Use when check output shows "WARN (format N)" lines, after a Scriptorium update, or when the owner asks to migrate.
argument-hint: [project root]
---

# Migrate to the next format (REQ-5, L-16)

A project pins the format of its rules in `.scriptorium/config.json` (no file means format 1). A rule from a newer format only warns until the project migrates, so an update never breaks it. Migrating is one-way and one format at a time.

**Review before the owner is asked.** Before you ask the owner to approve a document, a fresh reader that knows nothing of this conversation tries it. This is for PRODUCT, a PRD, an FRD, a UX document, a TP or a spec that passes its checks; a request or an ADR is not reviewed.

1. Run `bun "${CLAUDE_PLUGIN_ROOT}/scripts/check.ts" review-doc <document>`. Allow it 10 minutes, since a shell may stop a command after 2. It exits 0 when it finds no gap. If it says "nothing changed since the last approval", the document needs no review.
2. If it lists gaps, close in the document each one marked MUST. Look for the answer in the documents it rests on, in the code or in another source. Only when none of them settles it, ask the owner, one question at a time, each with your recommendation, and write the answer in the document.
3. Run `review-doc` again, until it exits 0 or prints "reviews in a row list a gap". If it prints that line, stop and tell the owner what it says.

If it says "reviewModel is not set in the project configuration", ask the owner which model reviews the documents, and recommend `claude-sonnet-5-6`. Write the full model id in `.scriptorium/config.json` as `"reviewModel": "<model>"` and keep the other keys. If the edit hook refuses that file, never go around it: write a request (`/scriptorium:request`) with a line of its own that says `Short path: .scriptorium/config.json`, and edit the file once the owner has accepted the request. Then run `review-doc` again.

When you commit the document, commit its review record with it: the file that `review-doc` wrote under `docs/reviews/`.

Here this is for each document that the steps below change or create and that goes to the owner, such as the small specs that replace a large one.

1. **See what changes.** Show the owner the dry run; it writes nothing:
   ```bash
   bun "${CLAUDE_PLUGIN_ROOT}/scripts/cli.ts" migrate .
   ```
   (The same run through check.ts: `bun "${CLAUDE_PLUGIN_ROOT}/scripts/check.ts" migrate .`.) It lists every failure under the next format, the rewrites it would make, and what needs judgment.
2. **Ask before changing.** Migration rewrites documents in place, on a branch of their own. Ask the owner to go ahead.
3. **Mechanical part.**
   ```bash
   bun "${CLAUDE_PLUGIN_ROOT}/scripts/cli.ts" migrate . --apply
   ```
   It makes only the rewrites it listed. When the next format then passes, it moves the pin and stops.
4. **Judgment part**, for what it listed and could not rewrite. From format 1 to 2:
   - **A spec with several tasks or over the caps:** split it into small specs with `/scriptorium:spec`: one spec per task, rows quoted from the FRD with `check.ts excerpt`, at most 3 files, one done command. Mark the old spec `Status: Superseded by <first new spec> (YYYY-MM-DD)`, or delete it when nothing links to it. An approved spec that is split goes back to the owner for approval.
   - **An approved example with no test:** tag the test that covers it (`covers: <slice>/FRD-NN/<ID>`), or add a waiver with a reason to the FRD, which the owner approves.
   - **A document with a version line:** delete the line; git and release tags are the history.
   - **Code commits without a changeset:** nothing to fix in the past; from now on every code commit adds one.
5. **Run it again** with `--apply` until the pin moves. Then `check.ts status .` must pass with no `WARN (format` lines.
6. **Commit** the migration in its own pull request, and say which format it reaches.

Never edit the pin by hand to skip a failure: the pin says which rules the project keeps.
