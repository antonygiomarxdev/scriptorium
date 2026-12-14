# SPEC-01-11: The branches and the process agents follow

Status: Approved (2026-12-13)
Approval: content dQY8Yn-zqd4E; rests on ../../requests/REQ-51-gitflow.md 6DGUGdiyCLKp
Rests on: ../../requests/REQ-51-gitflow.md
Blocked by: none

## Summary

One run: add `develop` to the push branches CI listens to, and write the branch model and the release and hotfix steps in `CLAUDE.md`, so an agent starting a goal knows where to branch. The release workflow itself changes in SPEC-01-12.

Last change: 2026-12-12, first draft

One spec is one agent run: at most 80 lines, 3 files and one done command. Too big: split it into another spec, never add context. A spec decides nothing new.

## Rows
Quoted from: ../../requests/REQ-51-gitflow.md
- GL-1: `main` holds released code and receives only `release/x.y.z` and `hotfix/<slug>` merges; `develop` is where work integrates; `feature/<slug>` starts from `develop`.
- GL-2: CI runs on every pull request and on pushes to `main` and `develop`.

## Files
| Path | Create or change | Holds |
|---|---|---|
| `.github/workflows/ci.yml` | Change | The push trigger lists `main` and `develop` (GL-2) |
| `CLAUDE.md` | Change | The branch model, and the release and hotfix steps, in place of the Version Packages line (GL-1, GL-3, GL-4) |
| `.changeset/gitflow.md` | Create | An empty changeset: no user of the plugin notices this (workflow and process text only) |

## Reuses
- Nothing to reuse: the spec changes one workflow line and rewrites the process bullet in `CLAUDE.md`.

## Tests first
No test: a workflow trigger is proven by the run it starts. The pull request proves the `pull_request` half of GL-2, and the run on `develop` after the merge proves its push half. The branch model of GL-1 is prose no check reads.

## Build
1. In `.github/workflows/ci.yml`, `on.push.branches` becomes `[main, develop]`.
2. In `CLAUDE.md`, replace the release bullet ("Releases: merging the Version Packages pull request…") with:
   - Branches: `main` is released code; `develop` integrates the work; `feature/<slug>` starts from `develop` and comes back through a pull request; `release/<x.y.z>` is cut from `develop` when releasing; `hotfix/<slug>` starts from `main` for an urgent fix. Only a `release/*` or `hotfix/*` merge reaches `main`.
   - Releasing: on `release/<x.y.z>`, run `bunx changeset version` and `bun scripts/sync-version.ts`, commit, and open the pull request into `main`. The merge tags `v<x.y.z>` and publishes the release; then merge the branch back into `develop` and delete it.
   - A hotfix adds one patch changeset on `hotfix/<slug>`, runs the same two commands there, and follows the same path from `main`, then back into `develop`.
   - Every change a user would notice adds a changeset (`bunx changeset`).
3. Create `.changeset/gitflow.md` holding only the two `---` lines (an empty changeset).

## Done when
`bun scripts/check.ts status .`

## Out of scope
`version.yml`, which SPEC-01-12 changes. Rewriting `HANDOFF.md`.

## Open questions
None.
