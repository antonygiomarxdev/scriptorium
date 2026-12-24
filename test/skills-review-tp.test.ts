import { test, expect } from "bun:test";
import { STEPS, INSTALL_STEPS, skill, missing, block } from "./review-steps.ts";

const ASK: Record<string, string> = {
  tp: "Run the checks, show the owner the output",
  init: "Run the checks, show the owner the output",
  scriptorium: "Nothing advances with an open question.",
};
const OWN: Record<string, string> = {
  init: "Ask the questions of a review one at a time; the questions that fill PRODUCT (step 4) still go in batches.",
  scriptorium: 'Ask the questions of a review one at a time; the Owner questions of "Asking the owner" still go in one message.',
};

// covers: chain/FRD-18/EX-14
test("EX-14: the tp, init and scriptorium skills hold the review steps and the ask text, in order", () => {
  for (const name of ["tp", "init", "scriptorium"]) {
    expect(missing(name, skill(name), [...STEPS, ASK[name]])).toEqual([]);
  }
});

// covers: chain/FRD-18/EX-14
test("EX-14: the tp, init and scriptorium skills hold the same review block as spec", () => {
  for (const name of ["tp", "init", "scriptorium"]) {
    const b = block(skill(name));
    expect(b).not.toBe("");
    expect(b).toBe(block(skill("spec")));
  }
});

// covers: chain/FRD-18/EX-14
test("EX-14: the init skill holds the install steps and its line comes right after install, as in adopt", () => {
  expect(missing("init", skill("init"), [...INSTALL_STEPS, "3. Copy each template"])).toEqual([]);
  const line = (text: string) =>
    text
      .split("\n")
      .map((l) => l.trim())
      .find((l) => l.startsWith("Right after `install`, and before"));
  expect(line(skill("init"))).toBeDefined();
  expect(line(skill("init"))).toBe(line(skill("adopt")));
});

// covers: chain/FRD-18/EX-14
test("EX-14: the init and scriptorium skills hold their own build text, word for word, after the review block", () => {
  for (const name of ["init", "scriptorium"]) {
    const s = skill(name);
    expect(block(s)).not.toBe("");
    expect(s).toContain(OWN[name]);
    expect(missing(name, s, [block(s), OWN[name]])).toEqual([]);
  }
});

// REQ-68, D-79
test("the tp skill asks only for the FRDs of the release being built, and reads the later ones as drafts", () => {
  const s = skill("tp");
  const steps = [
    "comes once the FRDs of the release being built are approved",
    "every FRD of the release being built approved, in every slice",
    "Ask the owner which FRDs that release holds when no document says it",
    "if an FRD of that release is a draft, or a later one is not written yet, stop and say which",
    "Every other FRD is written, at least as a draft: read it before you choose",
    "If the cross-cutting TP read this FRD as a draft, read the cross-cutting TP against it first",
    "A choice that no longer holds is changed there, and the cross-cutting TP goes back to the owner",
    "which FRDs were approved when it was written and which it read as drafts",
    "That sentence is true of its day: leave it as it is when one of them is approved later",
    "The TP of such an FRD says whether every choice of the cross-cutting TP still held, or which one changed",
  ];
  expect(missing("tp", s, steps)).toEqual([]);
  expect(s).not.toContain("every FRD of every slice approved");
});
