# REQ-73: A slice TP finds the ADRs of its own slice

Status: Accepted

## Summary
Status looks for the ADRs a TP cites only in docs/adr/, so an approved slice TP that cites an ADR kept in docs/<slice>/adr/ fails under format 5 and blocks migration. The ask: look in the TP's own slice as well, and check every ADR a line cites.

Last change: 2027-01-02, opened and accepted by the owner; the owner added the literal status of slice ADRs and the check of every id on a line (D-82)

## Who asked and when
Lead Deputy, the lead agent of the Deputy project, 2027-01-02, in a message to Lead Scriptorium. The owner, Antony, accepted it the same day.

## What they said
> Con la v0.19.1, `status` solo busca las ADRs citadas en `docs/adr/`, pero Deputy guarda las ADRs de cada slice en `docs/<slice>/adr/`. Por ejemplo, ADR-014 a ADR-017, que los TPs de slice citan en la rama del PR #236 (c248d86). En formato 5 eso pasa de warning a failure y bloquea `migrate --apply`: son 5 de las 107 fallas en la rama de #236. Lo que se necesita es que la búsqueda de ADRs también resuelva `docs/<slice>/adr/` (o lo que decidás que sea canónico) y un release.

## The problem behind it
Deputy keeps the ADRs of each slice in that slice's folder and numbers them within the slice, so the same number names different decisions in different slices. Status does not see those ADRs, and the project cannot migrate to format 5 unless it moves them.

## Evidence
- One adopting project, Deputy. At commit c248d86 it has 16 ADRs in docs/adr/ and 93 in the adr folders of seven slices; 17 of its 20 ADR numbers occur in more than one folder.
- Status at format 4 reports 5 warnings for accepted ADR-014 to ADR-017 of the knowledge and setup slices; the migrate dry run lists the same 5 as failures under format 5.
- How many other projects keep ADRs per slice: unknown.

## Decision
Accepted, owner 2027-01-02, D-82, by the short path: FRD-08 and SPEC-08-17.
- SA-1: A TP at docs/<slice>/tp/ resolves a cited ADR in docs/<slice>/adr/ first, then in docs/adr/, and never in other slices.
- SA-2: The cross-cutting TP at docs/tp/ resolves a cited ADR only in docs/adr/.
- SA-3: The status is read from the ADR file that is found. Owner, 2027-01-02: an ADR found in a slice is judged by the status written in that file, even when its number is at or below legacyAdrsThrough. ADRs in docs/adr/ keep their current legacy handling.
- SA-4: The TP check gets the same resolution as status.
- SA-5: The change goes through the fix path, and the skill texts that say docs/adr/ are updated separately, later.
- SA-6: It ships as hotfix 0.19.2 from main.
- SA-7: Owner, 2027-01-02: when one line cites several ADRs, such as "ADR: ADR-011, ADR-012", both status and the TP check check every id on that line, each by the same slice-first rule.
