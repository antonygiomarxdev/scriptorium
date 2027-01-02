# REQ-72: The checks run no program that a repository's configuration names

Status: Open

## Summary
With the project taken from the file, the edit gate runs git in the repository of any file the agent edits, and git can run a program named in that repository's configuration. The ask: the hooks turn that off for the git they start.

Last change: 2027-01-02, adds the folder laid out as a repository and what stops it

## Who asked and when
The lead, 2027-01-01, from finding R-155; the owner asked for the request to be prepared.

## What they said
The owner agreed that a request be prepared so that the hooks turn off that automatic execution of git, also in the edit gate. (Paraphrased.)

## The problem behind it
A downloaded repository that holds `docs/PRODUCT.md` is a chain project. An edit of one of its files makes the gate read that chain with `git ls-files`, which runs the program of `core.fsmonitor`. Version 0.19.1 looks only at the project of the session; the branch of REQ-66 does not.

## Evidence
- Reproduced on the unreleased branch of REQ-66, 2027-01-01, Windows, git 2.56.0: an edit in such a repository ran the program.
- In the same test `git ls-files` and `git status` ran it and `git log` did not.
- Whether turning `core.fsmonitor` off is enough for every git call of the hooks: not measured.
- A folder with no `.git`, holding `HEAD`, `objects`, `refs` and `config`, inside a project: `git ls-files` there ran the program, from the shell check and from the edit gate (R-158, 2027-01-02, Windows, git 2.56.0). All of it is plain files.
- On that folder, either `core.fsmonitor=false` or `safe.bareRepository=explicit` stopped the program. With the second, a normal repository, a linked worktree and a submodule still answered.

## Decision
Waiting for the owner. To be settled before 0.20.0.
