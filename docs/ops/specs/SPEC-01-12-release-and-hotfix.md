# SPEC-01-12: A release is tagged when it reaches main

Status: Approved (2026-12-13)
Approval: content 1CDYD9mrlXMM; rests on ../../requests/REQ-51-gitflow.md 6DGUGdiyCLKp
Rests on: ../../requests/REQ-51-gitflow.md
Blocked by: SPEC-01-11

## Summary

One run: `version.yml` stops versioning changesets and committing to `main`; after CI passes on `main` it only tags and releases the version `package.json` already holds. The workflow tests follow.

Last change: 2026-12-12, first draft

One spec is one agent run: at most 80 lines, 3 files and one done command. Too big: split it into another spec, never add context. A spec decides nothing new.

## Rows
Quoted from: ../../requests/REQ-51-gitflow.md
- GL-5: `version.yml` tags and releases the version in `package.json` that has no tag yet; it no longer versions changesets or commits to `main`.

## Files
| Path | Create or change | Holds |
|---|---|---|
| `.github/workflows/version.yml` | Change | Drop the pending-changeset step, `changeset version` and the commit to `main`; keep the untagged check and the tag-and-release step, gated only by untagged (GL-5) |
| `test/version.test.ts` | Change | The RL tests follow the new path; each fails against the old workflow (GL-5) |

## Reuses
- `test/version.test.ts` `workflow()`, `steps()`, `stepOf()`, `runStep()`: the helpers that read and run the workflow's steps.
- `.github/workflows/version.yml` `untagged` and the tag-and-release step: kept as they are.

## Tests first
Rewrite the release tests before the workflow changes, each with the covers tag of the case it proves:
- GL-5, versioning: the workflow does not run `changeset version` and does not commit or push to `main`; it still checks out the branch CI ran on, queues its runs, and never forces.
- GL-5, tagging: the tag-and-release step runs only when `untagged` is true; a version with a tag releases nothing; the untagged step still leaves the run alone when `main` moved past the commit CI passed on.
- Nothing publishes to npm (unchanged).
Run `bun test test/version.test.ts`: against the current workflow, the new versioning and tagging assertions fail.

## Build
In `.github/workflows/version.yml`:
1. Replace the header comment with: "After CI passes on a push to main, tag and release the version in package.json that has no tag yet. The release branch bumps it and the merge to main brings it; nothing here versions or commits."
2. Delete the "Look for pending changesets" step (`id: pending`) and the two steps it guarded: "Version the pending changesets" and "Commit the version and changelog to main".
3. In "Tag and release the new version", the `if:` becomes `steps.untagged.outputs.untagged == 'true'`.
Change nothing else: the checkout, concurrency, `untagged`, notes check, tag push and release stay.

## Done when
`bun test test/version.test.ts`

## Out of scope
`ci.yml` and `CLAUDE.md`, which SPEC-01-11 changes. The actual cut of the next release branch.

## Open questions
None.
