import { test, expect } from "bun:test";
import { STEPS, skill, missing, block } from "./review-steps.ts";

const ASK = "Run the checks, show the owner the output";
const NAMES = ["prd", "frd", "ux"];

// covers: chain/FRD-18/EX-14
test("EX-14: the prd, frd and ux skills hold the review steps in order, and then the ask text", () => {
  for (const name of NAMES) expect(missing(name, skill(name), [...STEPS, ASK])).toEqual([]);
});

// covers: chain/FRD-18/EX-14
test("EX-14: the three skills hold the review block of the spec skill, word for word", () => {
  for (const name of NAMES) {
    expect(block(skill(name))).not.toBe("");
    expect(block(skill(name))).toBe(block(skill("spec")));
  }
});

// covers: chain/FRD-18/EX-14
test("EX-14: the block comes after ## Finish and before the ask text", () => {
  for (const name of NAMES) {
    const text = skill(name);
    const finish = text.indexOf("## Finish");
    const start = text.indexOf(block(text));
    expect(finish).not.toBe(-1);
    expect(finish).toBeLessThan(start);
    expect(start + block(text).length).toBeLessThan(text.indexOf(ASK));
  }
});

// covers: chain/FRD-18/EX-15
test("EX-15: a copy of the frd skill without review-doc fails and names the frd skill", () => {
  const copy = skill("frd").replaceAll("review-doc", "");
  expect(missing("frd", copy, [...STEPS, ASK])).toEqual(['frd: check.ts" review-doc <document>', "frd: Run `review-doc` again, until it exits 0"]);
});

// covers: chain/FRD-18/EX-15
test("EX-15: a copy of the frd skill without the block fails on the 10 steps and not on the ask text", () => {
  const text = skill("frd");
  expect(block(text)).not.toBe("");
  const copy = text.replace(block(text), () => "");
  expect(missing("frd", copy, [...STEPS, ASK])).toEqual(STEPS.map((step) => "frd: " + step));
  expect(STEPS).toHaveLength(10);
});
