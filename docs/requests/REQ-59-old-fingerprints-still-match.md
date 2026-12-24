# REQ-59: A spec approved before the Blocked by change does not fail drift

Status: Accepted

## Summary

A spec approved before SPEC-15-1 was fingerprinted with its `Blocked by:` line inside. Since SPEC-15-1 the line is left out, so every such spec reads "body changed since approval" although nobody touched it, and the Stop hook blocks until another team re-approves it. The fix makes the check also accept the fingerprint form used just before SPEC-15-1, so unedited specs pass again. The warning wording, a bulk re-stamp command, a version in the token and limiting the hook to changed files are separate asks, left for later requests.

Last change: 2026-12-18, accepted by the owner (D-67); opened from issue #61

## Who asked and when
An adopting project's maintainer, 2026-12-18, in issue #61 on this repository.

## What they said
The Stop hook failed every turn on a spec nobody had touched. The file was byte-identical to its only commit, and `check.ts spec` passed while `check.ts drift` failed. The stored token came from before the fingerprint algorithm changed, so every spec approved under the old form reads as edited. They ask that the check recognize the older form instead of calling it an edit.

## The problem behind it
The fingerprint changed twice: FRD-08 (formatting is not drift) and SPEC-15-1 (the `Blocked by:` line is outside it). `same` in `scripts/drift.ts` accepts the current form and the form before FRD-08 (V1), but not the form between them. A spec approved in that window has a token that matches neither, so it fails drift with a false message.

## Evidence
- Measured 2026-12-18 on this repo: the fingerprint of SPEC-01-14 under the code just before SPEC-15-1 (`09fb640^`) is `SJJpWFkM1Tcw`; under the current code it is `4_ltbPDZKrGa`; `same` returns false for the old one.
- Issue #61: one spec in a large checkout, approved 2026-11-22, with a checkout 178 commits behind the fix on its main branch.
- Unknown: how many specs of other adopting projects were approved in that window.

## Decision
Accepted, owner 2026-12-18, D-67:
- FP-1: the drift check also accepts the fingerprint form used just before SPEC-15-1 (the current rules with the `Blocked by:` line kept). A spec whose stored token matches that form passes, with no message; a spec whose body really changed still fails.
- FP-2: the FRD gets one example for it (EX-24 of FRD-15), so the case cannot come back.
- Not in this request: a new warning message, `approve --restamp`, a version inside the token, and the Stop hook checking only changed files. Each is its own request if the owner wants it.

Short path: scripts/drift.ts
