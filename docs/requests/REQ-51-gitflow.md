# REQ-51: Gitflow: develop, release branches and hotfixes

Status: Accepted

## Summary

The owner wants the repository's process defined on Gitflow: `develop` integrates the work, `release/x.y.z` branches carry a release to `main`, and `hotfix/<slug>` branches go from `main` back to it. Today one branch per goal goes straight to `main` and the version workflow versions every push, so the release path changes with the branches. This request also fixes the process text agents read.

Last change: 2026-12-12, accepted by the owner (D-60)

## Who asked and when
The owner, 2026-12-12, in the session that merged the pin fix.

## What they said
> define el proceso con gitflow también (Define the process with Gitflow too.)

And when offered the cheaper mapping, the owner chose "Gitflow completo (develop, release/*, hotfix/*)".

## The problem behind it
The repository has branches but no written model. Each goal takes a branch off `main`, a pull request and an automatic merge, and `version.yml` versions pending changesets, commits them to `main`, tags and releases. That is GitHub Flow. An agent starting a goal cannot tell where to branch, and `CLAUDE.md` still describes the older "Version Packages" pull request. A release has no branch of its own, so the version bump and the release notes land on `main` with no review of the bump.

## Evidence
- `CLAUDE.md` names a "Version Packages pull request that CI keeps open", which REQ-16 replaced on 2026-11-22.
- `.github/workflows/version.yml` runs `changeset version` and commits to `main` (pinned by the RL tests in `test/version.test.ts`).
- No `develop` branch existed before 2026-12-12.

## Decision
Proposed from the owner's choice on 2026-12-12. The rows a spec can build:

- GL-1: `main` holds released code and receives only `release/x.y.z` and `hotfix/<slug>` merges; `develop` is where work integrates; `feature/<slug>` starts from `develop`.
- GL-2: CI runs on every pull request and on pushes to `main` and `develop`.
- GL-3: a `release/x.y.z` branch cut from `develop` carries the version bump (`bunx changeset version`, `bun scripts/sync-version.ts`) and merges into `main`; that merge tags and releases the version, and the branch merges back into `develop`.
- GL-4: a `hotfix/<slug>` branch off `main` adds a patch changeset and the version bump, merges into `main`, which tags and releases it, and merges back into `develop`.
- GL-5: `version.yml` tags and releases the version in `package.json` that has no tag yet; it no longer versions changesets or commits to `main`.

REQ-16 row RL-1 (a release on every push to `main` that carries changesets) is replaced by GL-3 and GL-5; REQ-16 stays as history. The cost the owner accepted: two merges per delivery and a release branch to cut.
