# REQ-60: The Stop hook checks only the documents the session changed

Status: Accepted

## Summary

The Stop hook blocks a session on any document of the chain that fails drift, even one the session never touched. A session about unrelated work cannot stop until someone re-approves another team's spec. This request asks that the hook look only at the documents that differ from `HEAD` in the working tree, as its own message ("the documents you changed") already says.

Last change: 2026-12-18, accepted by the owner (D-67); opened from issue #61

## Who asked and when
An adopting project's maintainer, 2026-12-18, in issue #61 on this repository.

## What they said
The hook says "the documents you changed" but blocks on a file the session never changed; a session about unrelated work cannot stop until another team's spec is re-approved. They ask that the hook check only the files that differ from `HEAD` (or from the session's start), not every spec in the chain.

## The problem behind it
The hook runs the drift check over the whole chain, so one stale approval anywhere stops every session in that checkout. The same hole also hides real edits, because the owner learns to re-approve without reading.

## Evidence
- Issue #61, 2026-12-18: the hook failed every turn on one unedited spec, in a checkout 178 commits behind its main branch.
- Unknown: how many sessions across adopting projects were stopped this way.

## Decision
Accepted, owner 2026-12-18, D-67:
- ST-1: the Stop hook reports drift only for documents that differ from `HEAD` in the working tree, and for the documents that rest on them. A stale document nobody changed does not stop a session; the full chain check stays available as a command and in CI.

Short path: scripts/hook-stop.ts
