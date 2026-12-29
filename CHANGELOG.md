# scriptorium

## 0.19.1

### Patch Changes

- bf89709: The cross-cutting TP needs approved only the FRDs of the release being built. The FRDs of later releases stay as drafts, the TP names them, and each one is read against the TP when its turn comes (REQ-68).

## 0.19.0

### Minor Changes

- 794cf9d: `approve`, through `check.ts`, `drift.ts` or `scriptorium`, now refuses a document whose version no review found free of gaps, unless its content is the one that was last approved, one that rests on or quotes a document not approved as it is now, and, from format 2, a spec whose done command passes before the work. The first two hold in every project, whatever its format. Set `reviewModel` before you update: ask the owner which model reviews the documents (`claude-sonnet-5-6` is recommended) and write it in `.scriptorium/config.json` as `"reviewModel": "<model>"`, keeping the other keys. Where the edit gate refuses that file, change it through an accepted request with the line `Short path: .scriptorium/config.json`. Then run `check.ts review-doc <document>` before you approve.

### Patch Changes

- c48fe43: The adopt skill sets `legacyAdrsThrough` in the same edit as `reviewModel`, so the edit hook does not refuse the second one.

## 0.18.0

### Minor Changes

- c798881: `check.ts review-doc <doc>` gives a document to a fresh reader, on the model that `reviewModel` names in `.scriptorium/config.json`, and writes its answer to `docs/reviews/`.

### Patch Changes

- 34def3e: A change to a script or a file under `src` now also runs the border test.
- 69f41d4: A test now checks the borders between the domains of `src` and fails on a skipped door, a cycle, an upward import or a loose file.
- 0c6aa6f: A spec that rests on a TP and quotes an FRD counts as built once its rows are tagged, and `status` no longer reports its rows as changed.
- eec34cf: A change under `src/` now also starts the examples run in CI.
- bcde510: The drift check now accepts the fingerprint form used just before the Blocked by line was left out, so specs approved earlier and never edited pass instead of reporting "body changed since approval" (issue 61).
- b2b8839: `history` works for a document in a folder with an accent, and a document or a list of files over 1 MiB is read from git.
- 6f409f5: The ops and review skills now end with an "If it fails" block that points to the feedback skill, so a failed step or an unclear rule is reported and recorded (REQ-57).
- 4d7807c: The nightly mutation run lists the TypeScript files under `src/<domain>` alongside `scripts/`, so unmapped parts are reported.
- 96f9eaf: The pre-commit check reads documents in a folder with an accent as documents, so it checks them and asks for no changeset or spec.
- 0dff13a: The migrate skill has a fresh reader review a document before it goes back to the owner.
- 8588350: The prd, frd and ux skills have a fresh reader review a document before the owner is asked to approve it.
- 5ee54a6: The spec, adopt and status skills have a fresh reader review a document before the owner is asked to approve it.
- de3cf51: The tp, init and scriptorium skills have a fresh reader review a document before the owner is asked to approve it, and init asks for the model that reviews.
- 9f9be1e: The over-cap message for a spec now says to split the spec (REQ-56).
- 999a0d4: The typecheck and the package file list now include the `src` folder.
- 3cfa4cf: The Stop hook no longer stops a session for a stale approval in a document the session did not change; it still reports the documents it changed and the ones that rest on them (issue 61).
- 8203f8d: The summary check of a pull request now leaves out the Status and Approval lines, as the fingerprint does, so clearing or approving a document no longer needs a "Summary unchanged" waiver line (REQ-61).

## 0.17.0

### Minor Changes

- 92c8671: New skill `/scriptorium:feedback`: what to record when a step of the chain fails or a rule is unclear, and when to draft an `agent-feedback` issue for Scriptorium itself (REQ-57). The `request` skill ends with an "If it fails" block that points to it, and a test fails a listed chain skill without the block.

## 0.16.3

### Patch Changes

- d601cfd: One definition of a built spec for `independent` and the tracked-path check (REQ-55), `format-wait` counts only `v<digits>` tags as the last release, `migrate` counts the rework queue in its dry run, and SPEC-15-2 names the message the check emits.

## 0.16.2

### Patch Changes

- da75da2: A ratchet prevention keeps the open findings of its cause in the rework log and lists them as open by ratchet.
- 25d0272: The tracked-path check skips a built spec, accepts a path a Files row marks Delete, and names a tracked file that ends with a rejected path.

## 0.16.1

### Patch Changes

- 5b7ca40: The repository works on Gitflow: `develop` integrates the work, `release/x.y.z` carries the version to `main`, and the version workflow tags and releases an untagged version.

## 0.16.0

### Minor Changes

- ba7e05b: A prevention in the rework log may name a checks row of kind command, gate, hook or ratchet (a Kind column in docs/CHECKS.md); any other kind fails. A table with no Kind column reads every row as a command.
- fb19641: A cause of rework that no tool catches can be declared open by judgment: a Prevention cell `judgment: <reason>` passes the rework check, and status prints the cause with its open findings and the reason.
- f754e0d: A ratchet prevention names, in the Baseline cell of its checks row, a file that holds one whole number: the count its command may never exceed. Status fails a missing file or one that holds anything else.

### Patch Changes

- 13733e8: Continuous integration runs the format check (`scripts/format-wait.ts`) on every change to the default branch.
- 1e10d59: `scripts/format-wait.ts` fails a change that adds a rule of a new format while this repository is pinned too far below it: migrate first or hold the rule back.
- 0a94b96: A check reads the pin of the project that holds the document

## 0.15.0

### Minor Changes

- 388aa4e: `drift.ts backfill-blocked-by [root]` gives every existing spec a `Blocked by: none` line where it has none, and prints the files it changed.
- 09fb640: The fingerprint of a document ignores a `Blocked by:` header line, so adding or changing it does not make an approved spec fail.
- 61bdbe0: Every spec carries a `Blocked by:` line in its header: a format 6 check, a warning below format 6.
- 57c8846: A name on a spec's `Blocked by:` line must be a strictly earlier spec of the same folder: a format 6 check, a warning below format 6.
- 972dd19: `check.ts blockers <folder>` prints, for each spec not built, the specs on its `Blocked by:` line that are not built either.
- 7c3d95b: The graph holds a blocked-by edge from each spec to the earlier specs its `Blocked by:` line names, and a `ready` query lists the specs not built whose blockers are all built.
- 0afe3e2: The spec skill asks for thin vertical slices, a refactor as a spec of its own that comes first, and a `Blocked by:` line; the spec template holds the line.

## 0.14.0

### Minor Changes

- d0d1622: The edit hook and the pre-commit gate look for a spec's test tags in every test file of the project, so a tagged test in `apps/x/test` unlocks its file.
- ca826fd: At format 6, status, impact and independent specs read tags from every test file of the project, so a spec whose rows are tagged in a nested test folder counts as built.
- f9cdd22: The document check hook runs trace when the project has any test file, not only a root `test/` folder.
- 9729ee6: The migration dry run reads the list of test files under the format it checks, so a dead tag in a nested test folder shows as failing under format 6.
- 7603fc0: `check.ts trace` with no folder reads every test file of the project, at any depth; a dead tag outside the root test folders fails at format 6 and is a warning below.

## 0.13.0

### Minor Changes

- 8345ecc: Approving a spec records the hash of each row it quotes and of the rows those name, instead of a hash of the whole parent document.
- 74545c1: `clear` on a spec writes the row record: it rewrites only the row hashes, and a spec with an old whole-parent record gets the rows.
- e455f11: New verb `drift.ts changes <spec>` prints, for each changed or missing row of a suspect spec, the id, its old text and its new text.
- 691094a: New verb `drift.ts rewrite-records [root]` rewrites the old whole-parent Approval line of each approved spec that is not suspect to the row record, and lists each suspect spec without touching it.
- 8345ecc: A spec approved with a row record is suspect only when a row it lists changed or is gone; other changes to its FRD no longer force it to be approved again.
- 008c150: The status skill tells an agent to read `drift.ts changes <spec>` for a spec suspect by a row, to say whether the spec still fits, and to leave the clear or the fix to the owner.

## 0.12.0

### Minor Changes

- 9c3d6cb: `check.ts status` fails a cycle of documents that rest on each other, naming them (format 6; a warning under an older pin).
- 1bd0223: New commands `check.ts impact <doc>#<ID>` (what rests on a row) and `check.ts orphans` (rows no spec quotes, ADRs and requests nothing cites).
- b1d8925: New command `check.ts independent` groups the specs not yet built by the files they name; groups can be built at the same time.
- a9b512c: `check.ts status` warns, for a spec not yet built whose quoted row changed, which tests tag the row and which files the spec names.

### Patch Changes

- 15581f9: `check.ts trace`, the gate and the pre-commit hook are about three times faster: fingerprints no longer repeat a header lookup per line, and the graph reads each file once.
- 26ba1ca: `check.ts orphans` no longer lists a request that a spec rests on or that a decision names.
- a87cbc4: `check.ts status` walks the chain once instead of three times.
- 1b7268a: `check.ts trace` and the gate take their documents from the chain graph instead of listing the docs folders themselves.

## 0.11.0

### Minor Changes

- 2f9b82f: The fix skill starts from a reproducing command, ranks three to five causes with a prediction each, tests one variable at a time, and asks for a property test and a `Fix of:` line in the spec.
- 1701238: Trace fails a built spec with a `Fix of:` line unless a test tags one of its rows with `property: FRD-NN/ID` (format 6; a warning under an older pin).
- 36a7f4e: The invariant skill gains a pass that lists the invariants existing code assumes, writes each as an INVARIANTS row and attacks it with a property test that holds or yields a counterexample.
- b6a827e: The spec and review skills refuse a test whose expected value is computed the way the code computes it; the expected value comes from a literal or the FRD example.

## 0.10.1

### Patch Changes

- 78ce615: The pre-commit gate reads the chain once per commit instead of once per staged file, so a commit of many files is faster.

## 0.10.0

### Minor Changes

- 7604e9e: Trace fails an untagged example of an approved FRD once every approved spec resting on it is built (format 6; a warning under an older pin).

  `check.ts trace --report` lists the ids each test file tags and counts the untagged rows per FRD.

## 0.9.1

### Patch Changes

- 4eec004: The README shows what Scriptorium does at a glance: a quick start, diagrams of one step, of a document's states and of the rework loop, the acronyms spelled out, and how it pairs with Puppeteering.
- cfb5fdb: The README names the two lenses: Scriptorium holds what a practitioner knows, Puppeteering how the agent works.

## 0.9.0

### Minor Changes

- 92fc6c7: An example, state or invariant of an approved FRD that no test tags is now pending, a NOTE, until its build has started. It fails as uncovered only when an Approved spec that quotes it in Rows is started, meaning another row that spec quotes carries a covers tag. This lets a project approve its documents before it builds. Waivers and tagged rows work as before.

## 0.8.0

### Minor Changes

- 30cadeb: Format 5. An approved TP that cites an ADR finds the ADR by the same file rule the tp check uses, so four-digit and legacy NNNN-name.md ADRs are found and a longer number is not mistaken for a shorter one. A cited ADR with no file fails the status check; a project pinned below format 5 gets a warning instead. Run migrate to move the pin.
- b041eed: The diagrams page gains "Draw before you build": draw the code as it is and the proposed change, mark existing, changed and new nodes by stroke, and turn each gap into an Open question, a Files row or a Reuses entry. The spec, fix, adopt and review skills link it. FR-CHAIN-11-5 names them.

### Patch Changes

- 30cadeb: The edit gate takes a file's project from the file, not from the session folder, when the file sits in a nested git worktree (.claude/worktrees/NAME/) that git lists for the session's repository. Such a file is gated by that worktree's own specs, and its docs/ files are exempt. A nested folder that is not a registered worktree, or a failing git, leaves the session folder as the project.
- b10a238: The edit hook finds a nested git worktree on Windows when the session path is an 8.3 short name.
- 5496627: A Reuses entry that names a directory now fails with "is a directory, name a file" instead of crashing with EISDIR. A Reuses section with no valid entry now says so and lists the three entry forms; "no Reuses section" is kept for a spec that has none.
- d49a203: The spec check no longer counts test files toward the cap of 3 Files rows, as the spec skill already says. A test file is one in a test folder or named .test. or .spec.

## 0.7.1

### Patch Changes

- aa62b72: Every check reads a document's kind from its path by one rule. An accepted ADR named ADR-NNNN-name.md or NNNN-name.md is no longer asked for a Last change line. An NNNN-name.md ADR shows in status and is checked on edit. FRD, UX, TP and spec numbers of three digits work everywhere. Files under research, retro and decisions are never read as chain documents.

## 0.7.0

### Minor Changes

- 828d512: The docs lint reads Mermaid blocks: a type GitHub does not render, a label with a bracket, a colon or HTML outside double quotes, HTML in any label, and a node named end in lowercase fail as format 4 rules (a warning for projects pinned below 4). A diagram over 15 nodes gets a warning; sequence diagrams are not counted.
- 091fb43: Format 4. The spec check fails a path in Files, Tests first or Done that git does not track, unless a Files row marks it Create, and fails a call whose argument count fits no declaration of the same name in a sibling spec. A TP's Architecture, each UX Flows section and an FRD's States (unless n/a) must hold a Mermaid block. skills/scriptorium/diagrams.md holds the diagram practices, linked from the PRODUCT, PRD, FRD, UX and TP skills. Projects pinned below 4 see these as warnings until they migrate.

## 0.6.0

### Minor Changes

- 26ae2d2: Releases happen by themselves: after CI passes on a push to main that carries changesets, the version workflow versions, commits, tags and creates the GitHub release. No Version Packages pull request is opened. A version that was committed but never tagged is tagged by the next run. Nothing is published to npm.

### Patch Changes

- ac9e456: The line cap leaves out the header Approval line, which approve writes, so approving a document at its cap no longer takes it over the cap.
- cde7b62: The approval fingerprint leaves out only the header Status and Approval lines. A body line that starts with "Status:" or "Approval:" is now covered by the approval, so text on it can no longer change unseen. Documents with those lines only in the header keep their fingerprints.

## 0.5.0

### Minor Changes

- 92ea292: An ADR file may be named NNNN-name.md as well as ADR-NNNN-name.md. A project that adopts the chain sets "legacyAdrsThrough" in .scriptorium/config.json: ADRs at or below it are not held to the ADR template or line cap, and a TP may cite one unless it says it is not accepted. The adopt skill sets it.
- a116f52: A header line "Links:" that holds only markdown links to https URLs stays out of the approval fingerprint, so adding a link to an approved document needs no new approval. The docs lint fails a Links line that holds anything else.
- f57ca58: The /scriptorium:retro skill and templates/RETRO.md are removed: the rework queue (docs/metrics/rework.md) is the one place a failure becomes a proven prevention. Skills, README and the larder example point at the queue. A docs/retro folder is still not read as a slice.
- a909ad5: Every spec names what it builds on in a Reuses section: existing code by path and name, a precedent spec, or "Nothing to reuse:" with a reason. The spec check fails a name that does not exist. A format 3 rule: format 2 projects get a warning.
- 34a05d7: `scriptorium rework history` rebuilds every finding of the rework queue from git and prints it per week, change and cause. The `/scriptorium:rework` skill turns the heaviest cause into a request for the owner. The adopt skill says where a verbatim export of another tool goes (archive/<tool>/ at the repo root, linked on a Source line). approve and clear find the project from the document path, so they work from any folder. A fixture of an adopted project is checked in the tests.
- a909ad5: The rework queue is checked: a finding needs a known cause, a cause found twice with no prevention blocks, and a prevention must hold. `scriptorium rework` prints the open findings per cause and per step. A format 3 rule.
- a909ad5: Every open question says who answers it: (Owner: <reason>), (Research) or (Lead). The skills research and decide first and ask the owner only the owner's questions, together. A format 3 rule.

### Patch Changes

- 92ea292: The approval fingerprint ignores runs of spaces, blank lines and table separator padding, so a formatter run at commit no longer invalidates an approval. Fingerprints written before still match.
- 5062745: Status lists an ADR at or below legacyAdrsThrough as "legacy" and never fails it for its status line; an ADR above the cutoff that writes "legacy" by hand still fails. The spec check compares a quoted table row cell by cell with each cell trimmed, so a formatter that pads a table no longer breaks it; the text inside a cell must still match exactly.
- ea1e342: The line cap leaves out the Links line, as the fingerprint does. Both now leave out only the first "Links:" line above the first "## " heading: a Links line in the body, or a second one in the header, is counted and fingerprinted like any line, so it can no longer hide a change or pad past the cap.
- a909ad5: A TP that rests on an accepted request or a registry cites that parent's ids instead of FR ids, and approve records that parent. ADR ids with four or more digits are read whole.
- b76ee60: Status no longer asks a TP that rests on a request or a registry for the cross-cutting TP. A Rests on path that does not exist fails the TP check, and approve on a request says that the owner accepts a request on its Status line.

## 0.4.0

### Minor Changes

- 57fc949: Where `.changeset/config.json` exists, the pre-commit hook fails a commit that changes code without a changeset; `bunx changeset --empty` marks a change no user notices.
- d6329f5: A `scriptorium` command runs every check outside Claude Code (`scriptorium status`, `lint`, `trace`, `migrate`, `install`, `pre-commit`), so CI and other agents can pin it by version. `scriptorium install` keeps the git hook in the committed `.scriptorium/` folder.
- 8fd8435: Approval records what a document said and what it rested on. `check.ts approve` writes an Approval line; `status`, the edit and Stop hooks, the pre-commit hook and CI fail an approved document whose body was edited or whose parent changed, until the owner approves again or runs `check.ts clear`.
- d115f85: New skills `/scriptorium:fix` (a bug or small change as one small spec on an FRD) and `/scriptorium:ops` (CI, configuration, dependencies and refactors as small specs on a TP, ADR, CHECKS row or request). `/scriptorium:review` reviews one spec's work: its rows are the criteria and its files the scope.
- 349da26: An agent can no longer edit code or configuration unless an approved spec names the file and the spec's FRD rows already have tests. The same rule runs on staged files in pre-commit. Format 1 projects only get a warning.
- 8fd8435: `check.ts history <doc>` prints a document's commits from git, the commit that approved it and the ids changed since.
- 8fd8435: The docs lint fails a document that carries a version number; git and release tags are the history.
- d6329f5: Each project pins the format of its rules in `.scriptorium/config.json`; a project with no pin keeps the rules of 0.3.0, so this update breaks nobody. Rules of a newer format print `WARN (format N): ...` until the project migrates with `scriptorium migrate` or `/scriptorium:migrate`. Format 2 holds the small spec rules, the coverage scan, the version-line lint and the changeset rule.
- 57fc949: Specs are small: one agent run each, with a `Rests on:` parent, the rows it builds quoted verbatim (`check.ts excerpt` prints them, the check proves them), at most 80 lines and 3 files, tests first and one done command. `check.ts done <spec>` runs that command for an approved spec. Existing specs must be split into this format; the Larder example shows how.
- 57fc949: Every chain document may be `Status: Superseded by <path> (YYYY-MM-DD)`: status lists it, drift and trace skip it, and an approved document still resting on it fails.
- 8fd8435: Tests carry `covers: slice/FRD-NN/ID` tags, and `check.ts trace` fails dead tags and approved examples, states or invariants nobody tests unless the FRD waives them with a reason. It runs in pre-commit and CI only, so unfinished tests do not block work in progress.

### Patch Changes

- c4bfa25: The edit hook reads the document path it is given with either slash, so a Windows path is recognised on every system.
- f9da579: The git hook no longer runs `bunx scriptorium`: that name on npm belongs to another project, so the hook could download and run someone else's code. It now runs `$SCRIPTORIUM_CLI`, or the path `install` writes to the untracked `.scriptorium/local`, and fails with "run scriptorium install" when it has neither. The package is renamed `@antonygiomarxdev/scriptorium`.
- 3fd8447: The migrate dry run lists every failure under the next format, lint and coverage included, so applying it never moves the pin past an unlisted failure.
- 3fd8447: Pre-commit blocks a commit that lowers the format pin, which would switch newer rules off. The edit gate refuses a test tag from another slice, and refuses an edit when the hook itself fails.
- 8fd8435: The release workflow tags and publishes only after the Version Packages pull request is merged, never from its branch.
- 8fd8435: `check.ts trace` scans files and slices in sorted order, so its output is the same on Windows and Linux.
- 3eb5965: The skills explain why the process runs in its order, each step with the evidence behind it, and the FRD, spec and review skills ask for the negative examples and Holds rows whose absence caused most review findings.

## 0.3.0

### Minor Changes

- effa6a6: CI fails a pull request that changes a chain document's body but not its Summary, unless the PR body says "Summary unchanged: <file or all>, <reason>".

### Patch Changes

- ab673fe: Checks: a TP is approved only when the cross-cutting TP and every ADR it cites are; lint fails dead link anchors and Replay paths that do not exist.

## 0.2.0

### Minor Changes

- 4286a2c: Checks follow the new layout and templates: `prd`, `frd`, `ux`, `tp`, `spec`, `status` and `summary`. FRDs are checked for EARS rows, examples per rule and quality criteria; specs for the ids their tasks test first; `status` for open questions under an approval.
- eafd945: Add one skill per chain step (init, prd, frd, tp, spec, status), an adopt skill that maps a project's existing documents to the chain and migrates them only after the owner approves the plan, and a marketplace manifest so the plugin installs from GitHub. Skills never overwrite an existing file.
- 22a4906: One skill per document type (request, PRD, FRD, UX, TP, ADR, spec, decision, glossary, invariant, concern, check, review, retro), each with a worked example; adopt migrates into docs/<slice>/ with the new templates.
- 8ae044f: Rules hold without the agent choosing to run them: plugin hooks check a document after each edit and run the status and lint before the agent stops, a git pre-commit script runs the same checks on staged documents, and CI runs them on every pull request.
- 5d1a8fe: New `scripts/lint-docs.ts`: fails documents that use banned phrases, link to missing files, hold filler sections, pass their line cap, leave a registry cell empty or copy a sentence from the PRD or PRODUCT.
- d48aa57: New templates and layout under docs/: every document opens with a kept-current summary; FRDs carry EARS behavior, rules with positive and negative examples, decision tables, states, invariants and measurable quality criteria; new REQUEST, UX, INVARIANTS, CROSS-CUTTING, CHECKS and RETRO templates.

### Patch Changes

- 9f99303: `check.ts status .` shows each document's full path instead of cutting its first letter.
