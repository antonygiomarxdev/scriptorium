# Technical Proposal: Scriptorium cross-cutting

Status: Approved (2026-12-24)
Approval: content P_6uwzV11KDy; rests on ../PRODUCT.md WYQLLUQoIF4u

## Summary

Scriptorium keeps every planning document as plain markdown in the repository, and a script checks each one before and after approval. A fingerprint written inside an approved document detects later edits and changed parents; the same rules run from agent hooks, a commit hook and CI. The choices below follow the recorded product decisions, and each choice cites its source.

Last change: 2026-12-23, TD-7: the refusals of `approve` in FRD-18 hold whatever the format (D-75); before that 2026-12-21, TD-8 on the code layout (modular monolith in src/<domain>/ with checked borders)

## Context

Scriptorium is a checked document chain packaged as a Claude Code plugin (`CLAUDE.md`, `docs/PRODUCT.md`). The chain slice specifies the parts this proposal covers: approval fingerprints (R-CHAIN-9, FR-CHAIN-01-2), the gate before code edits (R-CHAIN-15, FR-CHAIN-04-1), the three check layers (R-CHAIN-16), Changesets (R-CHAIN-29), and pinned formats with a command-line tool (R-CHAIN-30 to R-CHAIN-34, FR-CHAIN-03-11).

What exists today:

- The chain lives under `docs/` (D-16) and follows templates in `templates/`.
- The checks are TypeScript files in `scripts/`, run by Bun with no build step (`CLAUDE.md`). `scripts/check.ts` holds the document checks and other commands; `scripts/cli.ts` exposes it and the companion scripts as one command.
- The Claude Code plugin is declared in `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json`; skills live in `skills/` and hooks in `hooks/hooks.json`.
- Each project carries its rule format pin in `.scriptorium/config.json`; this repository pins format 5 (`.scriptorium/config.json`, `scripts/format.ts`). A missing pin means format 1 (L-16, FR-CHAIN-03-1).
- CI runs on every pull request and on pushes to `main` and `develop` (`.github/workflows/ci.yml`; D-60). A nightly mutation run and a release workflow also exist (`.github/workflows/mutation.yml`, `.github/workflows/release.yml`, `.github/workflows/version.yml`).
- Constraints from `docs/PRODUCT.md`: Bun is required on the machine; `${CLAUDE_PLUGIN_ROOT}` exists only in Claude Code; a pinned plugin version stays until it changes. D-15 requires independence from any one agent host; D-20 ships v1 for Claude Code only. D-28 requires plain markdown and git as history; D-32 forbids running any package fetched by name.

## Decisions

### TD-1: Which runtime and build model

- **Option A** Run the TypeScript scripts directly with Bun and ship no build output. Cost: every machine and CI job needs Bun installed; type errors need a separate `tsc --noEmit` check (`package.json` scripts).
- **Option B** Compile TypeScript with `tsc` for Node before running. Cost and failure: a generated output directory must be rebuilt before use, and editing a script without rebuilding runs stale JavaScript.

Chosen: Option A, because `CLAUDE.md` fixes Bun as the runtime and test runner with no build step, and `docs/PRODUCT.md` records that the checks run on Bun so Bun is required on the machine (`scripts/check.ts`). ADR: none: follows the existing package toolchain, not a new cross-system quality decision.

### TD-2: Where document state and approval records live

- **Option A** Keep documents as plain markdown and write an `Approval:` line inside each approved document, holding a fingerprint of its own body and its parents. Cost: editing a parent makes whole-file children suspect until cleared or re-approved (FR-CHAIN-01-5); specs already store row hashes instead (D-49).
- **Option B** Keep approvals and hashes in an external store such as a database or lock file. Failure: a clone or branch without the store cannot tell what was approved, and the document alone no longer records its approval; D-52 keeps no stored state.

Chosen: Option A, because D-28 chooses plain markdown adapted to any agent with git as history, L-14 records the parent and body hashes in an approval, and R-CHAIN-9 requires drift on a mismatch. ADR: none: the approved requirements already fix the markdown and fingerprint model (D-28, L-14).

### TD-3: How the checks are invoked outside the plugin

- **Option A** One `scriptorium` command in `scripts/cli.ts` with subcommands that delegate to `scripts/check.ts` and the companion scripts, keeping their output and exit codes. Cost: one launcher serves every caller, so a delegation error breaks all commands together; one more file to keep in the mutation map (`scripts/mutation.ts`).
- **Option B** Each host and workflow calls individual scripts directly. Failure: callers diverge on the script path and working directory, and two hosts can run different commands for the same rule; D-31 and L-16 ask for one runnable CLI.

Chosen: Option A, because D-31 says the checks ship as a command-line tool and L-16 names `scriptorium` with check, lint, trace, migrate, install and pre-commit, runnable with bunx and pinned in a project; D-15 keeps the chain independent of one host. ADR: none: the CLI contract is already set by D-31 and L-16.

### TD-4: Which layers enforce the rules

- **Option A** Three layers call the same scripts: plugin hooks inside the agent session, a git pre-commit hook, and CI on every pull request and push. Cost: the work runs more than once and there is no cross-run cache (D-50 defers one until measured); pre-commit computes chain state once per run (D-50).
- **Option B** Rely on one layer. Failure: CI alone lets an agent edit code or configuration during the session and only fails later; pre-commit alone is skipped by `git commit --no-verify` and never runs while the agent edits.

Chosen: Option A, because D-26 says a rule enforced only in prose does not count and must run without the agent choosing, L-12 defines the three layers, and R-CHAIN-16 requires them. ADR: none: the three-layer requirement is recorded in D-26 and L-12.

### TD-5: How the product reaches users

- **Option A** Package it as a Claude Code plugin with manifests, `skills/` and `hooks/hooks.json`, plus the CLI for use outside the host. Cost: hooks use `${CLAUDE_PLUGIN_ROOT}`, which exists only in Claude Code (`docs/PRODUCT.md`), so another host needs another way to locate scripts; a user without auto-update stays on the pinned version.
- **Option B** Ship only the CLI and templates, with each user wiring checks and hooks by hand. Failure: no hook runs unless the agent or person chooses to run it, which is the prose-only failure D-26 rejects.

Chosen: Option A, because D-15 keeps the chain independent of one host while D-20 ships v1 for Claude Code only, and `hooks/hooks.json`, `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` already package the plugin. ADR: none: the packaging scope follows D-15, D-20 and the product scope.

### TD-6: How versions and releases move

- **Option A** Changesets for version bumps, with full Gitflow: `main` holds releases, `develop` integrates, features start from `develop`, and `release/*` or `hotfix/*` branches merge into `main`. Cost: D-60 accepts two merges per delivery and a release branch to cut; every user-noticeable code change needs a changeset (`CLAUDE.md`, R-CHAIN-29).
- **Option B** Release on every push or use a cheaper branch mapping without a release branch. Failure: `docs/metrics/rework.md` R-24 records the version workflow publishing v0.4.0 from the version branch before its merge; D-60 replaced release-on-every-push.

Chosen: Option A, because D-22 sets Changesets for versions, D-60 chooses full Gitflow over the cheaper mapping and accepts its two-merge cost, and `version.yml` tags and releases only an untagged version after CI passes on `main`. ADR: none: release flow is recorded in D-22 and D-60.

### TD-7: How rule changes reach existing projects

- **Option A** Pin each project's rule format in `.scriptorium/config.json`; a failure from a format above the pin prints as a warning naming the format, and migration moves the pin one format at a time. Cost: an older project keeps old rules as warnings until it migrates. This repository pins format 5, the newest (`scripts/format.ts` `NEWEST`).
- **Option B** Fail every project on every new rule immediately. Failure: a tool update breaks an existing project before it migrates, against D-31's rule that no update breaks a project with no pin.

Chosen: Option A, because D-31 sets a per-project pin with format 1 as the default so no update breaks a project, and L-16 maps failures above the pin to `WARN (format N)` lines and defines one-way `migrate` with a dry run. One exception (D-75): the refusals of `approve` in [FRD-18](../chain/frd/FRD-18-reviewed-before-approval.md) hold in every project from the release that brings them, whatever its pin, and never turn into warnings. ADR: none: the format contract is recorded in D-31 and L-16.

### TD-8: How the code is laid out

- **Option A** A modular monolith: entry points stay in `scripts/` (the files the plugin manifest, the hooks, the skills and CI call by path), and the code goes in `src/<domain>/`, one folder per domain, one file per part. Three rules hold the borders: a domain exposes one door, `src/<domain>/index.ts`, and other domains and `scripts/` import only from it; dependencies point one way, from `scripts/` to the domains to shared helpers, with no cycle; effects (git, files, `process.exit`) sit in thin functions at the edge and the decision logic stays pure, taking paths and the environment as arguments. A test reads the imports and fails on a skipped door or a cycle. Cost: `src/` is a new root, so `tsconfig.json` `include`, the `files` list of `package.json` and the mutation map of `scripts/mutation.ts` must name it and the border test must exist, which is one ops spec; the 25 files of `scripts/` stay flat until a later request moves them one domain at a time.
- **Option B** Hexagonal or clean architecture, with ports and adapters for git, files and the clock. Cost: three layers for a command line tool of 3384 lines whose only outside effects are git, files and the clock, none of which anyone will swap; its one useful idea, effects at the edge and pure logic inside, is already in Option A.
- **Option C** Keep adding files to the flat `scripts/` folder. Failure: it holds 25 files today, `check.ts` alone has 1019 lines, and another adopting project's `scripts/` folder, with 81 files and 20 folders at its top level, shows where a flat folder goes when nothing bounds it.

Chosen: Option A, because a product is organised by domain and not by the kind of file, the borders are checked by a test and not left in prose, as the rule that a rule only in prose has nothing enforcing it (C-8 of the rework queue) asks, and the entry-point paths that skills and hooks call do not change. ADR: none: the layout is reversible by moving files and no quality attribute changes.

## Architecture

```mermaid
flowchart LR
  Plugin[Claude Code plugin] --> Skills[skills]
  Plugin --> Hooks[hooks.json]
  Docs[Markdown chain] --> Graph[Graph per run]
  Graph --> Check[check.ts]
  Graph --> Drift[drift.ts]
  Graph --> Gate[gate.ts]
  Hooks --> HookDoc[hook-doc-check.ts]
  Hooks --> HookGate[hook-gate.ts]
  Hooks --> HookStop[hook-stop.ts]
  HookDoc --> Check
  HookGate --> Gate
  HookStop --> Check
  CLI[cli.ts command] --> Check
  CLI --> PreCommit[pre-commit.ts]
  CI[GitHub workflows] --> Check
  CI --> PreCommit
  PreCommit --> Check
  PreCommit --> Gate
```

Parts:

- **Documents and templates**: `templates/` defines each document type; chain documents live under `docs/` (`scripts/kinds.ts`, D-16).
- **Graph**: `scripts/graph.ts` builds one in-memory graph per run with documents, rows, test and file nodes; nothing is stored (D-52).
- **Checks**: `scripts/check.ts` holds document checks and status, `scripts/drift.ts` fingerprints and approvals, `scripts/trace.ts` covers tags, `scripts/lint-docs.ts` lint, `scripts/summary-diff.ts` summary guard, `scripts/rework.ts` the rework queue.
- **Gate**: `scripts/gate.ts` decides whether an edit is allowed; `scripts/hook-gate.ts` applies it in the agent and `scripts/pre-commit.ts` applies it to staged files.
- **Hooks and plugin**: `hooks/hooks.json` maps PreToolUse, PostToolUse and Stop to the hook scripts; `skills/` holds one skill per step.
- **Command line**: `scripts/cli.ts` exposes checks, lint, pre-commit, install, migrate and rework.
- **CI and releases**: `.github/workflows/ci.yml`, `mutation.yml`, `version.yml` and `release.yml`; Changesets in `.changeset/`.

## Information

- **Chain documents**: markdown under `docs/`, each with a `Status:` line and, when approved, an `Approval:` line directly below it. Examples from this repository: `Status: Approved (2026-11-23)` with `Approval: content WYQLLUQoIF4u` in `docs/PRODUCT.md`; `Approval: content snoj6U6VBf57; rests on ../PRODUCT.md WYQLLUQoIF4u` in `docs/chain/PRD.md`.
- **Status values**: requests use Open, Accepted, Rejected or Merged into REQ-m; ADRs use Proposed, Accepted, Superseded or Rejected; other documents use Draft or Approved (YYYY-MM-DD) (R-CHAIN-22, `scripts/check.ts`).
- **Fingerprints**: `scripts/drift.ts` normalizes the body (line endings, trailing spaces, runs of spaces, blank lines, table padding; header Status, Approval, Links, Last change and Blocked by lines are excluded) and hashes with SHA-256, first 12 base64url characters. It accepts the current form and two earlier forms (D-67).
- **Spec row records**: a spec approval lists quoted parent rows instead of the whole parent, for example `Approval: content vQb2Kw7MHp3W; rows ../frd/FRD-01-drift-trace-history.md FR-CHAIN-01-29=G914UQykcbB5,...` in `docs/chain/specs/SPEC-01-10-independent-specs.md` (D-49).
- **Format pin**: `.scriptorium/config.json` holds `{"format": 5}` here; missing means format 1; `scripts/format.ts` knows formats up to 5 (D-31, L-16).
- **History and queue**: history is read from git on request (`scripts/history.ts`, R-CHAIN-24); `docs/metrics/rework.md` holds open rework findings only (D-32). Documents carry no version numbers (R-CHAIN-25).

## Interfaces and contracts

- **`scripts/check.ts` commands** (exit 0 pass, 1 fail with `FAIL` lines, 2 bad usage; newer-format failures print `WARN` and pass under an old pin): `prd <PRD> <SLICE>`, `frd <slice dir> <SLICE>`, `ux <slice dir>`, `tp <TP> <adr dir>`, `spec <SPEC>`, `excerpt <file> <ID>...`, `done <SPEC>`, `status [root]`, `summary <file>`, `approve|clear <doc> [root]`, `drift [root]`, `trace [root] [dirs] [--report]`, `impact <doc>#<ID> [root]`, `orphans [root]`, `independent [root]`, `blockers <folder>`, `migrate [root] [--apply]`, `history <doc>`.
- **Companion commands** (`scripts/cli.ts` usage): `lint [root]`, `pre-commit [--all root]`, `install [root]`, `rework [root]`, `rework history [root]`, and every check above as `scriptorium <command>` with the same output and exit code (FR-CHAIN-03-11).
- **Hooks**: PreToolUse on Edit, Write, MultiEdit and NotebookEdit runs `scripts/hook-gate.ts` and exits 2 on refusal; PostToolUse on Write, Edit and MultiEdit runs `scripts/hook-doc-check.ts`; Stop runs `scripts/hook-stop.ts` on changed documents and chain status (`hooks/hooks.json`, `scripts/hook-doc-check.ts`). Hook errors refuse edits (`scripts/hook-gate.ts`, FR-CHAIN-04-1).
- **Gates**: PreToolUse and pre-commit share `gateFile`; an approved, non-drifted spec must name the file in its Files table and its quoted FRD rows must have covers tags; docs, tests and `.changeset/` are exempt (D-30, `scripts/gate.ts`). Pre-commit also blocks a code change without a changeset where `.changeset/config.json` exists (L-15), a rework queue failure, and a one-way pin decrease (`scripts/pre-commit.ts`).
- **Contract tests**: `test/cli.test.ts` compares CLI output and exit codes with the scripts; `test/hooks.test.ts` covers hook entries and refusals; `test/gate.test.ts` covers gate decisions; `test/drift.test.ts` covers fingerprints and drift; `test/format.test.ts` and `test/frozen-formats.test.ts` cover the pin and released formats; `test/lint-docs.test.ts` and `test/summary-diff.test.ts` cover lint and summary rules; `test/install.test.ts` covers the installed hook.

## Threat model

Assets: approved document bodies and approval status, check scripts and configuration, the format pin, the rework queue, and release versions.

- **Agent edits code or configuration without an approved spec**: blocked by the PreToolUse gate, pre-commit, and CI (`scripts/hook-gate.ts`, `scripts/pre-commit.ts`, D-30, FR-CHAIN-04-1).
- **Agent or person approves without the owner**: the owner approves through a pull request merge (D-38); `docs/chain/PRD.md` records the merger check as partly met, so a local approval line is stopped only where the check applies.
- **Editing an approved body or parent**: the fingerprint mismatch fails drift until re-approval or clear (R-CHAIN-9, FR-CHAIN-01-4, FR-CHAIN-01-5).
- **Switching checks off through configuration**: configuration is gated like code (D-30), and lowering the pin in a commit is refused (`scripts/pre-commit.ts`).
- **Running someone else's package by name**: `scripts/install.ts` and the hook run `$SCRIPTORIUM_CLI` or a local script path, never a package fetched by name (D-32; `docs/metrics/rework.md` R-6).
- **Bypassing hooks**: shell edits bypass PreToolUse and `git commit --no-verify` skips pre-commit, so CI remains the net (FR-CHAIN-16; `docs/chain/frd/FRD-04-gate-before-code.md` QC-6).
- **Accepted limits**: hooks only act in a project with `docs/PRODUCT.md` (R-CHAIN-20); pre-commit reads the working-tree file, not the staged blob (`scripts/pre-commit.ts`).

## Testing

FRD ids become tests first, written before the implementation, and each new check gets a test where good input passes and a mutant fails (`CLAUDE.md`, L-8). The suite runs with `bun test --timeout 120000` (`package.json`); `test/` holds 24 test files. Format rules have frozen released examples under `test/fixtures` and tests that a new rule only warns under the previous pin (`test/frozen-formats.test.ts`, L-16). Property tests are seeded `bun:test` loops (D-51).

Gates and jobs in `.github/workflows/ci.yml`: a `changes` job computes the affected test plan with `scripts/affected.ts`; `test` runs on Ubuntu and Windows (`bun run test`, `bun run typecheck`, `bun run format:check`, plugin manifest version check, own documents via `check.ts status`, `lint-docs.ts`, `check.ts drift`, `check.ts trace`, and the Larder example when examples change); `docs` runs the document checks on document-only changes; `summary` runs `scripts/summary-diff.ts` on pull requests; `format-wait` blocks a new format rule until this repository's pin is ready (FRD-16, D-58).

Mutation scope: every script listed in the map in `scripts/mutation.ts`, each run with its own test files by the nightly workflow on `main` (`.github/workflows/mutation.yml`, D-34). A file whose run fails fails the job, and survivors go into one issue (`mutation.yml`; L-18). The whole suite also runs nightly on `main`.

## Risks

- **Checks judge form, not quality**: `docs/chain/PRD.md` Non-goals state that the checks do not judge whether a document is good; review covers that gap.
- **Whole-file parent hashes**: an edit to a parent makes its whole-file children suspect until cleared; only specs use row records today (D-49).
- **Bun dependency**: a machine or CI runner without Bun cannot run any check (`docs/PRODUCT.md` constraints).
- **Working-tree pre-commit shortcut**: pre-commit reads the working-tree file rather than the staged blob, so partially staged files can be judged by their unstaged content (`scripts/pre-commit.ts`).
- **Future rule under the current pin**: a rule added as format 6 would warn here until this repository raises its pin (FRD-16, D-58), which is the pin design working as intended.
- **Single large check file**: `scripts/check.ts` is 1,019 lines; a change there can affect many commands, which is why it sits in the mutation map with five test files.

## Open questions


None.
