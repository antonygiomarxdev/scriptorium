import { test, expect } from "bun:test";
import { STEPS, GREEN_KINDS, INSTALL_STEPS, skill, missing, block } from "./review-steps.ts";

const ASK: Record<string, string> = {
  spec: "A Q-n blocks approval",
  adopt: "Ask the owner which ones were already approved",
  status: "Show the table.",
};

const OWN: Record<string, string> = {
  spec: 'A gap that needs a new decision is closed first in the document that takes it, the TP or an ADR, as "A spec decides nothing new" says; then correct the spec.',
  adopt: "Review every migrated document this way, parents first, before you ask which ones were approved; one approved in the old process is reviewed too. Where a document and the code disagree, the code does not settle which is right: that gap is a question for the owner, as section 3 says.",
  status: 'This is for a draft you are about to send to the owner, for a document that a `drifted:` line calls "edited after approval", and for an approved one with no Approval record, before it goes to the owner. Closing the gaps that the review lists is not the fix that the text below leaves to the owner.',
};

// covers: chain/FRD-18/EX-14
test("EX-14: the spec, adopt and status skills hold the review steps, the green kinds and the ask text, in order", () => {
  for (const name of ["spec", "adopt", "status"]) {
    expect(missing(name, skill(name), [...STEPS, ASK[name]])).toEqual([]);
    expect(missing(name, skill(name), GREEN_KINDS)).toEqual([]);
  }
  expect(missing("adopt", skill("adopt"), [...INSTALL_STEPS, "The target layout"])).toEqual([]);
});

// covers: chain/FRD-18/EX-14
test("EX-14: the three skills hold the same review block, of 9 lines", () => {
  const specBlock = block(skill("spec"));
  expect(specBlock).not.toBe("");
  expect(specBlock).toBe(block(skill("adopt")));
  expect(specBlock).toBe(block(skill("status")));
  expect(specBlock.split("\n").length).toBe(9);
});

// covers: chain/FRD-18/EX-14
test("EX-14: each skill holds its own text of Build, word for word", () => {
  for (const name of ["spec", "adopt", "status"]) expect(skill(name)).toContain(OWN[name]);
  const adrs = "\n\nIf the project already has ADRs, set their cutoff in that same edit, with the key and the number that section 2 gives: after `docs/PRODUCT.md` exists, the edit hook refuses a second edit.\n\n";
  expect(missing("adopt", skill("adopt"), [...INSTALL_STEPS, adrs, "The target layout"])).toEqual([]);
});

// covers: chain/FRD-18/EX-14
test("EX-14: a copy of a skill without one step fails and names that step alone", () => {
  for (const literal of STEPS) {
    const copy = skill("spec").replaceAll(literal, "");
    expect(missing("spec", copy, STEPS)).toEqual(["spec: " + literal]);
  }
  for (const literal of GREEN_KINDS) {
    const copy = skill("spec").replaceAll(literal, "");
    expect(missing("spec", copy, GREEN_KINDS)).toEqual(["spec: " + literal]);
  }
  for (const literal of INSTALL_STEPS) {
    const copy = skill("adopt").replaceAll(literal, "");
    expect(missing("adopt", copy, INSTALL_STEPS)).toEqual(["adopt: " + literal]);
  }
});

// covers: chain/FRD-18/EX-14
test("EX-14: the status skill's ask text must come after the review steps and the green kinds number 5", () => {
  const s = skill("status");
  const copy = "Show the table.\n" + s.replace("Show the table.", "");
  expect(missing("status", copy, [...STEPS, "Show the table."])).toEqual(["status: Show the table."]);
  expect(missing("x", "", GREEN_KINDS)).toEqual(GREEN_KINDS.map((k) => "x: " + k));
  expect(GREEN_KINDS.map((k) => "x: " + k)).toHaveLength(5);
});
