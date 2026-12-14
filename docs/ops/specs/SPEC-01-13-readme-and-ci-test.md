# SPEC-01-13: The CI test and the README follow the branches

Status: Approved (2026-12-13)
Approval: content aF_wlXBVqsSg; rests on ../../requests/REQ-51-gitflow.md 6DGUGdiyCLKp
Rests on: ../../requests/REQ-51-gitflow.md
Blocked by: SPEC-01-11

## Summary

One run: update the test that pins the CI push branches to `main` and `develop`, and the README's release paragraph to the Gitflow path, so the suite is green and the repository's user-facing instructions match the process. SPEC-01-11 missed both files.

Last change: 2026-12-13, first draft

One spec is one agent run: at most 80 lines, 3 files and one done command. Too big: split it into another spec, never add context. A spec decides nothing new.

## Rows
Quoted from: ../../requests/REQ-51-gitflow.md
- GL-2: CI runs on every pull request and on pushes to `main` and `develop`.
- GL-3: a `release/x.y.z` branch cut from `develop` carries the version bump (`bunx changeset version`, `bun scripts/sync-version.ts`) and merges into `main`; that merge tags and releases the version, and the branch merges back into `develop`.

## Files
| Path | Create or change | Holds |
|---|---|---|
| `test/text.test.ts` | Change | EX-7 asserts `push.branches` is `[main, develop]`, and removing `develop` fails it (GL-2) |
| `README.md` | Change | The release paragraph describes the Gitflow path in place of the "Version Packages" one (GL-3) |

## Reuses
- `test/text.test.ts` `EX-7`: reads `.github/workflows/ci.yml`.

## Tests first
GL-2 changes first: the test must expect `/push:\n\s+branches: \[main, develop\]/` and its name must say "push to main and develop". It is green against the current `ci.yml`; prove it with the mutant that removes `develop` from a copy of `ci.yml`, where it must fail. GL-3 is prose: no test reads the README; the review reads it.

## Build
1. In `test/text.test.ts`, EX-7: replace `/push:\n\s+branches: \[main\]/` with `/push:\n\s+branches: \[main, develop\]/`, and rename the test to say "push to main and develop".
2. In `README.md`, replace the release paragraph with: "Every change a user would notice adds a changeset (`bunx changeset`). Releasing: cut `release/x.y.z` from `develop`, run `bunx changeset version` and `bun scripts/sync-version.ts`, commit, and merge into `main`; that merge tags `vX.Y.Z` and publishes the GitHub release. Merge the branch back into `develop`. A `hotfix/<slug>` follows the same path from `main` with a patch changeset. `bun run version` and `bun run release` still work by hand."

## Done when
`bun test test/text.test.ts`

## Out of scope
`CLAUDE.md`, `ci.yml` and `version.yml`, already built by SPEC-01-11 and SPEC-01-12.

## Open questions
None.
