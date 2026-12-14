# Developing Scriptorium

Scriptorium is a checked document chain (PRODUCT → PRD → FRDs → TP → ADRs → specs) packaged as a Claude Code plugin. Read [HANDOFF.md](HANDOFF.md) first.

- Runtime and test runner: Bun. No build step. `bun test` and `bun run typecheck` before each commit.
- Checks live in `scripts/check.ts`. Every new check gets a test where good input passes and a mutant fails.
- Use Scriptorium on itself: its own product documents follow the chain.
- Team runs follow [puppeteering](https://github.com/antonygiomarxdev/puppeteering). Findings about team practice go there as field-report issues.
- Branches: `main` is released code; `develop` integrates the work; `feature/<slug>` starts from `develop` and comes back through a pull request; `release/<x.y.z>` is cut from `develop` when releasing; `hotfix/<slug>` starts from `main` for an urgent fix. Only a `release/*` or `hotfix/*` merge reaches `main`.
- Releasing: on `release/<x.y.z>`, run `bunx changeset version` and `bun scripts/sync-version.ts`, commit, and open the pull request into `main`. The merge tags `v<x.y.z>` and publishes the release; then merge the branch back into `develop` and delete it.
- A hotfix adds one patch changeset on `hotfix/<slug>`, runs the same two commands there, and follows the same path from `main`, then back into `develop`.
- Every change a user would notice adds a changeset (`bunx changeset`).
- Commits: Conventional Commits, small. No `Co-Authored-By` or other attribution lines, in commits or pull requests.
- English for code, docs and commits.
