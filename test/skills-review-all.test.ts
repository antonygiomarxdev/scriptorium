import { test, expect } from "bun:test";
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { STEPS, skill, missing, block } from "./review-steps.ts";

const APPROVES = /((check|drift|cli)\.ts"?|\bscriptorium) approve\b/;

function approvers(texts: Record<string, string>): string[] {
  return Object.keys(texts)
    .filter((name) => APPROVES.test(texts[name]))
    .sort();
}

const SKILLS_DIR = join(import.meta.dir, "..", "skills");
const TEXTS: Record<string, string> = Object.fromEntries(
  readdirSync(SKILLS_DIR)
    .filter((name) => existsSync(join(SKILLS_DIR, name, "SKILL.md")))
    .map((name) => [name, skill(name)]),
);

// covers: chain/FRD-18/EX-14
test("EX-14: each skill that tells the agent how to approve is found by the approvers helper", () => {
  for (const name of ["adopt", "frd", "init", "prd", "scriptorium", "spec", "tp", "ux"]) expect(approvers(TEXTS)).toContain(name);
});

// covers: chain/FRD-18/EX-14
test("EX-14: every skill that approves holds the review steps in order and then the approve step", () => {
  for (const name of approvers(TEXTS)) expect(missing(name, TEXTS[name], [...STEPS, " approve <"])).toEqual([]);
});

// covers: chain/FRD-18/EX-14
test("EX-14: the migrate and status skills hold the review steps in order", () => {
  expect(missing("migrate", skill("migrate"), [...STEPS, "1. **See what changes.**"])).toEqual([]);
  expect(missing("status", skill("status"), [...STEPS, "Show the table."])).toEqual([]);
});

// covers: chain/FRD-18/EX-14
test("EX-14: every approving skill, migrate and status, holds the review block of the spec skill word for word", () => {
  for (const name of [...approvers(TEXTS), "migrate", "status"]) {
    expect(block(TEXTS[name])).not.toBe("");
    expect(block(TEXTS[name])).toBe(block(TEXTS.spec));
  }
  expect(TEXTS.migrate).toContain("\n\nHere this is for each document that the steps below change or create and that goes to the owner, such as the small specs that replace a large one.\n\n");
});

// covers: chain/FRD-18/EX-14
test("EX-14: a made-up skill is caught by its own approve line and only by that", () => {
  const RUN = 'Run `bun "x/check.ts" approve <document>`.';
  const CLI = "Run `scriptorium approve <document>`.";
  expect(approvers({ ...TEXTS, zeta: RUN })).toContain("zeta");
  expect(approvers({ ...TEXTS, zeta: CLI })).toContain("zeta");
  expect(missing("zeta", RUN, [...STEPS, " approve <"])).toEqual(STEPS.map((step) => "zeta: " + step));
  expect(approvers({ a: "the owner approves it", b: 'bun "x/check.ts" review-doc <document>' })).toEqual([]);
});
