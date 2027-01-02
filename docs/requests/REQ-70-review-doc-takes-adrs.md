# REQ-70: An ADR gets a clean reading too

Status: Accepted

## Summary
`review-doc` refuses an ADR, so the decisions that are hardest to reverse are the only documents of the chain that no fresh reader compares with their parents and the code. The ask: the review takes ADRs.

Last change: 2027-01-01, accepted by the owner

## Who asked and when
The owner, 2027-01-01, in a working session.

## What they said
The gap review should also take ADRs. It slipped through when that review was defined. (Paraphrased.)

## The problem behind it
An ADR records a decision that is hard to reverse, shared by slices or that changes a quality attribute. Today only its form is checked. The owner accepts it by writing under its Status heading, with no reading that looks for what it leaves out or says wrong.

## Evidence
Read in version 0.19.1 (commit 2a39558):
- `scripts/review-doc.ts` refuses a document with no one-line `Status:`, and an ADR has a `## Status` section.
- FR-CHAIN-18-1 limits the review to the documents that `approve` takes, and `approve` takes no ADR.
- EX-6 of FRD-18 names only a request. Its test in `test/review-command.test.ts` also expects a proposed ADR to be refused.
- How many ADRs were accepted with a gap that a reading would have found: unknown.

## Decision
Accepted. A clean reading is required: `approve` takes an ADR and writes `Accepted` under its Status heading only after a clean reading of that version. ADRs already accepted stay as they are. It rests on FRD-18, which gets the examples.
