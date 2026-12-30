# REQ-69: A done command means what it says

Status: Accepted

## Summary
A done command runs in Bun's shell, which reads some forms differently from bash. Finished work can never pass, and work that does not exist can pass. The ask: the spec check refuses those forms and says what to write instead.

Last change: 2026-12-30, accepted by the owner

## Who asked and when
A session that works on another project that adopts the chain, 2026-12-25. The owner asked for the request on 2026-12-29.

## What they said
The done command of a spec does not run as bash reads it, so it can fail for the shell and not for the missing work, and the review takes that as the right failure. (Paraphrased.)

## The problem behind it
The done command is the proof that a spec is finished. It is written by someone who reads it as bash, and nothing says it is not. A reader of one spec may notice; no check does.

## Evidence
Measured on Windows with bun 1.4.4, comparing bash and Bun's shell:
- `! <command>` always fails with `command not found: !`.
- `if ! <command>; then exit 4; fi` exits 0 where bash exits 4.
- `test -n "$(git ls-files <missing file>)"` exits 0 where bash exits 1. `[ -n "$( )" ]` does the same.
- `test -z "$( )"` with two or more words exits 2 where bash exits 1.
- `$?` is not expanded.
- None of the 159 done commands of this repository uses these forms. The other project reports 33 specs that do.

Recorded as R-140.

## Decision
Accepted. The spec check refuses a done command with a `!` before a command, with `$( )` inside double quotes, or with `$?`, and names a form that works in both shells: `test ! -e <path>`, `git grep -q <pattern> -- <path>`, `test -z $(git grep -l <pattern> -- <path>)`. A project on an older format only gets a warning, as with the other new checks. It rests on the FRD of the spec check, which gets the examples.
