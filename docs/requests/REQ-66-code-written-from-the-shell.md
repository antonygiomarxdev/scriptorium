# REQ-66: Code written from the shell meets the gate too

Status: Accepted

## Summary
The gate before code looks only at the edit tools. An agent that writes files from the shell never meets it, and in a measurement that was the normal case: 6 of 6 sessions built a feature with no spec and no refusal. The ask: look at which files changed, not at how they were written, so that code no approved spec names is seen before the turn ends. It comes after the first release of REQ-65.

Last change: 2026-12-24, how often it happens and the three points to settle, answered by trials; before that 2026-12-23, opened and accepted by the owner, to follow the first release of REQ-65 (D-78)

## Who asked and when
The owner, 2026-12-23, on a finding of the session that develops Augur, confirmed here the same day.

## What they said
Yes to a request for this gap, to be done after the first release of REQ-65 so that it does not delay it.

## The problem behind it
R-CHAIN-15 says that code cannot be edited without an approved spec and that the gate does not depend on the agent choosing to run it. The edit hook runs for Edit, Write, MultiEdit and NotebookEdit. A file written by a shell command calls none of them, so the hook does not run. FRD-04 accepts this in QC-6 because the check at commit time and the run on the pull request look at the same rule. Both come late: by then the code is written, and in a project that installed neither, nothing looks at it.

## Evidence
- Six headless sessions, 2026-12-23, in a small project with the plugin loaded, format 3 and an approved PRODUCT. The request was plain: add two flags to a command, with tests. In all six the source file was changed from the shell, with no call to an edit tool and no refusal (R-130).
- The same edit given to the hook by hand is refused with "no approved spec names it in its Files table", so the rule works and the shell is outside it.
- None of the six loaded a skill of the chain: the refusal is what would have told them that a spec is needed.
- Limits: one model (Sonnet 5.5), one small task, edits accepted without asking. The sessions made no commit and the project had not run `scriptorium install`, so the check at commit time was not tried. An interactive session was not tried.
- How often in everyday use, counted by pattern on 2026-12-24 in the sessions of two weeks: code was written about 1,300 times from the shell and 76 times with an edit tool. No session used only edit tools.

## Decision
Accepted, owner 2026-12-23, D-78, after the first release of REQ-65. It changes FRD-04.
- SD-1: judge the result, not the command. Reading a shell command to guess which files it writes can be got around in many ways; the files that changed cannot.
- SD-2: Scriptorium owns the rule "no code that no approved spec names" in a project that uses it, and Augur builds no copy of it.
- The three points left to settle, answered by trials on 2026-12-24 and written in FRD-04:
  - The start is that of each command, not that of the session: what was already changed is never told.
  - A file of another session is told only when it changed while a command of this session ran in the same folder. The message says to leave it, and nothing is blocked for it.
  - The agent is told right after the command, and also at the start of the session. The end of the turn neither refuses nor warns again, except for a command still running in the background.
- Known limit: after a command the code is already written. This sees it before the owner is told that the work is done; it does not prevent it.
