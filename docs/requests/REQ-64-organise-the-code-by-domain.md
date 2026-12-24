# REQ-64: Organise the code by domain, not in one flat folder

Status: Accepted

## Summary

`scripts/` holds 25 files in one flat folder, and `check.ts` alone has 1019 lines. Another adopting project shows where that goes: 81 files and 20 folders at the top of its `scripts/`. The owner does not want Scriptorium to follow that pattern, since the code is part of the product and a product is organised by domain. New code goes in `src/<domain>/`; the existing files move one domain at a time.

Last change: 2026-12-21, decisions SD-3 to SD-7 split out so each ops spec quotes one row, SD-7 added after an independent review

## Who asked and when
The owner, 2026-12-21, in a session about the build of FRD-17, after looking at the `scripts/` folder of another adopting project.

## What they said
The timings code should not land in the flat scripts folder and grow without limit as in the other project. If it is part of the product, it should follow the structure of a product.

## The problem behind it
Every new part of Scriptorium has gone into `scripts/` as one more file, so nothing bounds the folder and a reader finds checks, hooks, release tools and utilities side by side. `src/` does not exist yet, so a new root needs `tsconfig.json`, `package.json` and the mutation map to name it.

## Evidence
- Checked on 2026-12-21: `scripts/` holds 25 files and 3384 lines; the largest is `check.ts` with 1019 lines.
- The other project's `scripts/` folder holds 81 files and 20 folders at its top level in one checkout, and 128 files in another.
- Unknown: how much time a reader loses in the flat folder.

## Decision
Accepted, owner 2026-12-21, D-72.
- SD-1: new code goes in `src/<domain>/`, one file per part. Entry points that the plugin manifest, the hooks, the skills and CI call by path stay in `scripts/`.
- SD-2: FRD-17 is built in `src/timings/`.
- SD-3: the typecheck, the package and the examples run of CI see `src/`: `tsconfig.json` `include`, the `files` list of `package.json` and the folder pattern that starts the examples run in `.github/workflows/ci.yml` name it.
- SD-4: the nightly mutation list reads `src/<domain>/*.ts` as it reads `scripts/*.ts`, so a part with no map entry is reported as unmapped.
- SD-5: a test fails on a skipped door (an import of `src/<domain>/` that is not its `index.ts`, from outside the domain), on a cycle between domains, and on an import from `src/` into `scripts/` other than the shared helpers `format.ts` and `paths.ts`, until a later move puts them in a domain.
- SD-7: the border test runs whenever a file of `scripts/` or `src/` changes, because it reads files and no import links it to the code it checks; the affected-test plan of CI adds it.
- SD-6: the files of `scripts/` move one domain at a time, each move its own small spec, because a move touches the Files table of every approved spec that names the file. The domains and the move order are decided when this part starts.
