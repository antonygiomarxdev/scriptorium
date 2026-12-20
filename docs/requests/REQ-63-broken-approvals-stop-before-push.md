# REQ-63: A change that breaks approved documents is stopped before it leaves the machine

Status: Accepted

## Summary

A branch in another adopting project deleted files that four approved specs cite in their done-when command. Every approval broke, nothing stopped the push, the branch was merged, and the next session there was blocked in documents it never touched (issue 75). The ask is a layered guard so the change that breaks approvals is the change that fails. The analysis is below; the decisions are the owner's and are still open.

Last change: 2026-12-20, accepted by the owner (D-70) with one principle: the session that makes a change answers for what it breaks, before it leaves the machine

## Who asked and when
A session of another adopting project, 2026-12-20, by a cross-session message, asking how Scriptorium should stop this. The owner, 2026-12-20, said yes to opening this request and asked that the part be analyzed with care because it is delicate.

## What they said
A hook before a Bash call, run on `git push` in a project with a chain, that runs `drift` over the whole project and exits with 2 naming the broken approval. It would also cover an agent that tries `--no-verify`, since it runs before git. It would not cover a push by hand outside Claude Code; an optional git pre-push would. The sender asked three things: block always or only when the diff touches docs or deletes files; whether something like this already exists; and whether it belongs in the plugin or as a template each project installs.

## The problem behind it
The break happened in a change that touched no approved document by name: it deleted files that approved specs cite. So the spec's own text was unchanged, the fingerprint of its parent was not what failed, and no document edit hook ran. Only a whole-project `drift` sees it.

## Evidence
- One case, four specs, merged with the continuous-integration run green (issue 75).
- Checked in this repository on 2026-12-20: its own workflow runs `check.ts drift .`, but no document an adopting project reads (README, HANDOFF, the skills) tells it to run `drift` in its continuous integration. `scripts/pre-commit.ts --all <root>` exists and does not install itself.
- Unknown: how many adopting projects run `drift` in CI today.

## Analysis for the decision
- The hard guard is the pull request run (R-CHAIN-16 layer 3), because it does not depend on an agent. The gap is that nothing gives an adopting project that step. A workflow snippet that ships with the plugin and runs `check.ts drift` closes the case that happened.
- A hook on `git push` is an early warning, not the guard. It reads the command text, so `git -C x push`, an alias or a script that pushes can slip past, and a push by hand never meets it.
- Blocking on every failing document repeats issue 75: a push of unrelated work blocked by someone else's break. Blocking only the failures the branch adds needs `drift` run on the base too, which costs a checkout of the base documents.
- Failing closed on the hook's own error would stop every push of every project when the hook breaks. Failing open with a warning leaves the pull request run as the hard guard.

## Decision
Accepted, owner 2026-12-20, D-70. The owner's principle: finding the break after the merge leaves nobody answerable; the session that deletes or renames, who holds the context, answers for the effect, even when it did not know it. So the check sits where that session works, and the pull request run is the net.
- SD-1: both layers ship: the push hook, where the author answers, and a documented CI step as the net. Neither waits for the other.
- SD-2: the hook blocks only failures not present at the base, and warns about the rest. Its message names the change that caused each one, such as the deleted file a spec cites, so the author knows what to restore or bring to the owner.
- SD-3: the hook sits in the plugin, and fails open with a warning on its own error.
- SD-4: an optional git pre-push stays a documented extra.
- Not in this request: the re-stamp of mechanical renames asked in issue 75 and issue 61 (a separate request).
