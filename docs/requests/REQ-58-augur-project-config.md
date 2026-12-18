# REQ-58: The project carries its Augur config, with the merge setting on auto

Status: Accepted

## Summary

The tooling that drives this repository's sessions is now called Augur, and it reads its settings from `.augur/config.json` on the default branch. This repository has no such file, so its merge hook treats every merge as the owner's, even though the owner wants the lead to merge pull requests whose checks pass. This request adds `.augur/config.json` with `"merge": "auto"`. It takes effect once the file reaches `main`, with the next release.

Last change: 2026-12-18, accepted by the owner

## Who asked and when
The owner, 2026-12-18, in the lead session, after the merge hook blocked a pull request.

## What they said
The owner said to set the merge setting to auto and to drop the old folder of the previous tool name, because the tooling is now Augur.

## The problem behind it
The Augur merge hook reads the setting from the default branch of the remote, on purpose: a session cannot grant itself `auto` by editing a local file. With no `.augur/config.json` there, the hook answers `owner`, and the lead stops at every pull request and waits. The old folder `.puppeteering/` held an untracked config that the hook no longer reads first.

## Evidence
- 2026-12-18: the hook refused the merge of pull request #62 twice, with the message that the merge setting is owner.
- `plugins/augur/hooks/merge-gate.js` reads `.augur/config.json` from `origin/HEAD`, `origin/main` or `origin/master`, and treats a missing file as `owner`.

## Decision
Accepted by the owner's message of 2026-12-18. The file `.augur/config.json` is added with `"merge": "auto"`; the untracked `.puppeteering/` folder was already deleted. It is a configuration file, so the pre-commit gate asks for this request:

Short path: .augur/config.json
