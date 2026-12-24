# REQ-67: The tests delete the folders they make

Status: Accepted

## Summary
Each run of the suite leaves 832 folders in the system temporary folder, and the computer of the lead now holds more than 390,000 entries there. That makes every start of Bun inside that folder about 30 times slower, so the suite takes from 7 to 21 minutes where it could take 3 and a half. The ask: every run works inside one folder of its own and deletes it at the end, and the folders left before are deleted once.

Last change: 2026-12-24, opened and accepted by the owner

## Who asked and when
The session that leads the work, 2026-12-24, while it measured how long a hook takes (R-137). The owner had asked before why the commands and the tests take so long.

## What they said
The tests should leave the computer as they found it, and waiting for them should not cost ten minutes.

## The problem behind it
The tests make their projects with `mkdtemp` in the system temporary folder, and most never delete them. Bun reads the list of every folder above the one it starts in, so each start there pays for all the folders left before. Each run makes the next one slower.

## Evidence
- One run of the suite left 832 folders. The temporary folder of the lead had 390,972 entries on 2026-12-24.
- A start of Bun inside that folder takes about 550 ms, and 17 ms elsewhere.
- The same suite, same computer, same day: 448 s with that folder and 209 s with an empty one, 745 passes each.
- Tried in a copy with the whole suite: with one folder for the run, deleted by `afterAll`, 745 passes and no folder of the tests left. It took 491 s, with other work on the computer: this stops the growth, and the time comes back only when the old folders are deleted too.
- Deleting the folder when the process exits does not work: Bun does not run that handler in `bun test`.
- Unknown: how much it changes on the servers, which start with an empty folder each time.

## Decision
Accepted, by the short path. `bunfig.toml` names a file that `bun test` loads before the tests, `test/tmp.ts`, which makes the folder of the run, points TEMP, TMP and TMPDIR to it and deletes it in `afterAll`. Done when a run of the whole suite passes and leaves no new entry in the temporary folder. The folders left by earlier runs are deleted once by hand, with the yes of the owner of the computer.

Short path: bunfig.toml
