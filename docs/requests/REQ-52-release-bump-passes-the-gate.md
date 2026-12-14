# REQ-52: A release bump commit passes the gate

Status: Accepted

## Summary

The documented Gitflow release step (on `release/x.y.z`, run `bunx changeset version` and `bun scripts/sync-version.ts`, commit) is refused by the repository's own pre-commit: no approved spec names `.claude-plugin/plugin.json` or `CHANGELOG.md`, and the changeset rule wants a new changeset in the bump commit. Cutting release 0.16.1 stopped here.

Last change: 2026-12-14, accepted by the owner

## Who asked and when
The lead, 2026-12-14, while cutting release/0.16.1 after the owner chose Gitflow (D-60).

## What they said
> .claude-plugin/plugin.json: no approved spec names it in its Files table. ... CHANGELOG.md: no approved spec names it in its Files table. ... Changeset missing: .claude-plugin/plugin.json is staged without a new .changeset/*.md. (pre-commit output)

## The problem behind it
Under Gitflow the version bump is committed on the release branch by a person or an agent, as `CLAUDE.md` says. The pre-commit gate only knows feature commits: it demands an approved spec for every file outside docs, tests and changesets, and a new changeset for every commit that touches code. A generated bump touches `package.json`, `.claude-plugin/plugin.json` and `CHANGELOG.md` and deletes the consumed changesets, so it satisfies neither. Before Gitflow the version workflow made this commit in CI, with no local hook, and the gap never showed.

## Evidence
- On `release/0.16.1` cut from `develop` at 1848c9e, `bunx changeset version` and `bun scripts/sync-version.ts` produced version 0.16.1, and `git commit` was blocked with the text above.
- `CLAUDE.md` and SPEC-01-12 document the step; the closed review's walkthrough of the release path did not run it.

## Decision
Accepted by the owner, 2026-12-14. The rows a spec builds:

- RB-1: a release bump commit changes only `package.json`, `.claude-plugin/plugin.json` and `CHANGELOG.md`, and deletes `.changeset/*.md` files; the pre-commit gate and the changeset rule let it pass.
- RB-2: a commit that also changes any other file still needs an approved spec naming that file and a new changeset.
- RB-3: on `release/x.y.z`, the documented step (`bunx changeset version`, `bun scripts/sync-version.ts`, commit) works, with no extra changeset and no extra approval.
