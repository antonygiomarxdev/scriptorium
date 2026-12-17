# REQ-55: One definition of a built spec for check independent and the tracked-path skip

Status: Open

## Summary

After 0.16.2 an adopting project measured that `check independent` and the built-spec skip of the format 4 tracked-path check (REQ-53) can disagree on which specs are built. They are two copies of the rule: `notBuilt` in `scripts/graph.ts` and `builtSpecIds` in `scripts/check.ts`. Where they differ, a spec counts as built for one and not for the other. This request asks for one exported definition in the graph, used by both, with examples that pin a spec quoting no row ids and a spec whose parent is not a graph document.

Last change: 2026-12-16, examples added from the adopting project and the cause pinned to specs quoting no FRD example id

## Who asked and when
An adopting project, through an Orca message quoted on GitHub issue #34 (2026-12-16), after migrating formats 3 to 5 on 0.16.2.

## What they said
> Antes de nuestra fan-out, 0.16.2 dejaba 617 hallazgos de formato 4; 234 eran `is not a tracked file` en 135 specs aprobadas. De esas 135, `check independent` listaba 115 como no construidas; pero el salteo de REQ-53 usa builtSpecIds, que exige spec aprobada + todas las filas citadas con covers vía el padre restsOn, y esas 115 no entraban. O sea que `independent` y `builtSpecIds` no coinciden en qué es «built»: si la idea de REQ-53 es que la spec construida es historia, conviene que las dos definiciones hablen igual.

## The problem behind it
`notBuilt` (`scripts/graph.ts` line 201) treats a spec as built when it is Approved and has a `restsOn` parent and every id in its Rows is covered, so a spec quoting no row ids passes `every` on an empty list and counts as built. `builtSpecIds` (`scripts/check.ts` line 373) repeats the rule with an extra `!n.spec.ids.length` guard, so the same spec counts as not built there. In the adopting project the specs that disagree quote no FRD example id at all: their Rows cite a decision row from DECISIONS.md or prose, so `ids` is empty; `independent` counts them as built and the tracked-path skip never exempts them. In the measurement, 115 of 135 specs with path findings were in this case (209 findings), and no spec went the other way (exempted by the skip while listed by `independent`). Any future change to one copy can drift from the other; rules of the chain should have one source (FRD-01 RULE-10: a built spec is history; FRD-10 RULE-4: the tracked-path check skips it).

## Evidence
- `scripts/graph.ts` lines 201-207: `notBuilt`, used by `independent`, `changedQuotes` and `ready`.
- `scripts/check.ts` lines 373-387: `builtSpecIds`, a second copy with `!n.spec.ids.length`.
- Issue #34 comment and Orca message, 2026-12-16: 135 specs with `is not a tracked file` after round 1; `check independent .` did not list 115 of them (so judged them built) and the skip exempted none of those 115 (209 findings). Zero specs went the other way.
- Three example specs from that project: `docs/ci/specs/SPEC-04-4-vitest-sql-text.md`, `docs/ci/specs/SPEC-06-15-delete-check-doc-contents.md` (Rows quote D-58 from DECISIONS.md) and `docs/ci/specs/SPEC-06-23-touched-ratchets-out.md`.

## Decision
Open. Proposed: export one function from `scripts/graph.ts` that returns the built spec ids of a graph, call it from `notBuilt` and from `trackedFails`, and add examples for a spec with an empty Rows id set and one resting on a registry so both commands agree. Changes FRD-01 or FRD-10 if the empty-rows case must be spelled out; needs the owner's decision on whether a spec quoting no row ids is built.
