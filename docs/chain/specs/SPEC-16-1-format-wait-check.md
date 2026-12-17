# SPEC-16-1: A new format's rules wait for this repository's pin

Status: Approved (2026-12-17)
Approval: content id5UeovzlBeu; rows ../frd/FRD-16-rules-wait-for-own-format.md FR-CHAIN-16-1=1eEYkgn1Zded,FR-CHAIN-16-2=ipB_WQTks9y-,FR-CHAIN-16-3=k_i15vXsk7vx,FR-CHAIN-16-5=_QBRLM0Qw78a,RULE-1=QlhhF5BtZepy,RULE-3=cmgMmJ3qe3vU,EX-1=W6CjBOjJqEjx,EX-2=SKZBM8MTZ70m,EX-3=bWZ11TAv8txM,EX-4=nEM_yzs6Tx3A,EX-5=q02ri2Wc8uTW,EX-6=exgFOHr4OWfQ,EX-9=h8u-f_ZDfJcv
Rests on: ../frd/FRD-16-rules-wait-for-own-format.md
Blocked by: none

## Summary

`bun scripts/format-wait.ts [root]` finds the highest `[format N]` tag in the checks at the working tree and at the last release tag, and fails when the working tree adds a format above the release's while this repository's pin is below that format minus one. With no release tag it passes and says so. It answers REQ-48 LD-3 (D-58) and is the first of two specs.

Last change: 2026-12-16, the last release is the last tag named v<digits>, so another tag is ignored (EX-9)

One spec is one agent run: at most 80 lines, 3 files and one done command. Too big: split it into another spec, never add context. A spec decides nothing new.

## Rows

| EX-1 | RULE-1 | positive | The last release's highest format is 6, the change's highest is 6, and the pin is 2 | the check runs | it passes: no new format |
| EX-2 | RULE-1 | negative | The last release's highest format is 6, the change adds a rule of format 7, and the pin is 2 | the check runs | it fails with "a rule of format 7 needs this repository pinned at 6 or above; the pin is 2: migrate first or hold the rule back" |
| EX-3 | RULE-1 | boundary | The same, and the pin is 6 | the check runs | it passes |
| EX-4 | RULE-1 | boundary | The same, and the pin is 5 | the check runs | it fails naming format 7, pin 5 and format 6 |
| EX-5 | RULE-1 | boundary | No release tag exists, and the change holds rules of format 6 | the check runs | it passes and prints "no earlier release" |
| EX-6 | RULE-1 | positive | The checks of a commit tag rules as formats 2, 3, 4 and 6 | the highest format of the commit is asked for | it is 6 |
| EX-9 | RULE-3 | boundary | A tag wip sits after the release tag v0.1.0, whose highest format is 6, the change holds a rule of format 7, and the pin is 2 | the check runs | it ignores wip and fails naming format 7 and pin 2 |

## Files
| Path | Create or change | Holds |
|---|---|---|
| `scripts/format-wait.ts` | Create | `highestFormat(texts: string[]): number`, `formatWait(root: string): { lines: string[]; code: number }` and the command line (EX-1 to EX-6, EX-9) |
| `scripts/mutation.ts` | Change | The MAP line `"scripts/format-wait.ts": ["test/format-wait.test.ts"]`, in name order |
| `test/format-wait.test.ts` | Create | One test per row above; EX-1 to EX-5 on a git repository made in a temporary folder with a tag `v0.1.0` (all rows); EX-9 adds a `wip` tag after it |
| `.changeset/format-wait.md` | Create | A patch changeset: a new format's rules wait for this repository's pin |

## Reuses
- `scripts/format.ts` `readFormat`: the pin of `.scriptorium/config.json`.
- `scripts/history.ts` `git` helper shape: `execFileSync("git", args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] })`.
- Precedent: SPEC-13-5-rewrite-row-records.md, a one-shot command with lines and an exit code.

## Tests first
EX-1, EX-2, EX-3, EX-4, EX-5, EX-6, EX-9, written before the code, without it in view. Each fails before the build because `scripts/format-wait.ts` does not exist. EX-9 fails before this change: without the filter a tag `wip` becomes the last release and then equals the change, so it passes.

## Build
`highestFormat(texts)`: the largest N over every match of `/\[format (\d+)\]/g` in the texts, 0 when none. `formatWait(root)`:
1. `tag = git describe --tags --abbrev=0 --match "v[0-9]*"` in `root`, so only a release tag names the last release; if git fails, return `{ lines: ["no earlier release"], code: 0 }`.
2. `now = highestFormat(` the text of each file `git ls-files scripts` lists that ends in `.ts`, read from disk `)`.
3. `then = highestFormat(` the text of each `.ts` path of `git ls-tree -r --name-only <tag> scripts`, read with `git show <tag>:<path>` `)`.
4. `pin = readFormat(root)`. If `now > then && pin < now - 1`, return `{ lines: ["a rule of format " + now + " needs this repository pinned at " + (now - 1) + " or above; the pin is " + pin + ": migrate first or hold the rule back"], code: 1 }`.
5. Else return `{ lines: ["formats: highest " + now + ", last release " + then + ", pin " + pin], code: 0 }`.
Command line: `if (import.meta.main)` print the lines (to stderr when code is 1) and exit with the code; the root is `process.argv[2] ?? "."`. A tag in a comment counts like one in a string: `// shortcut: comments are read too; exclude them if one ever names a future format`.

## Done when
`bun test test/format-wait.test.ts`

## Out of scope
Running it in the workflow (SPEC-16-2). Checking adopting projects: it reads this repository only.

## Open questions
None.
