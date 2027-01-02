# REQ-71: An edit is refused when the gate does not run

Status: Accepted

## Summary
The edit gate refuses when it fails inside, but when its hook does not run at all, or runs out of time, Claude Code lets the edit through. The ask: close that. The fix the host documents would also stop every Edit and Write, in any project, on a machine without Bun.

Last change: 2027-01-01, accepted by the owner with the strict block, after REQ-66 and before 0.20.0

## Who asked and when
The owner, 2027-01-01, in a working session.

## What they said
Comparing Scriptorium with the official documentation of Claude Code showed a small hole in the edit gate. When the hook cannot start, for example with no Bun or no script, or runs out of time, the edit passes, against what the script itself says: "a gate that fails open is no gate". The documented fix is `"onFailure": "block"` on the PreToolUse hook; its effect on people without Bun should be decided before it is added. (Paraphrased.)

## The problem behind it
`scripts/hook-gate.ts` turns its own errors into exit 2. Nothing turns a hook that never ran into a refusal, so the project believes it is gated while it is not. The check at commit time still refuses the file, where it is installed.

## Evidence
- `hooks/hooks.json` in 0.19.1: the PreToolUse entry has no `onFailure`.
- The host's documentation (https://code.claude.com/docs/en/hooks) gives `onFailure` for command hooks, from Claude Code 2.1.295. Read in part; not found there: whether a plugin's hooks take it, and what an older version does with it.
- The owner ran the script alone with a broken input in 0.19.1: it refused. Not tried in a real session of Claude Code.
- How often the hook failed to run: unknown.

## Decision
Accepted by the owner, 2027-01-01: the strict block, `"onFailure": "block"` on the PreToolUse hook, knowing that without Bun no Edit or Write passes in any project. It is built after REQ-66 and before 0.20.0, and this acceptance publishes nothing (D-81). It rests on FRD-04, which gets the examples.
