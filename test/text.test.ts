import { test, expect } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(import.meta.dir, "..");
const read = (p: string) => readFileSync(join(ROOT, p), "utf8");

// covers: chain/FRD-05/EX-5
test("the spec template has Reuses between Files and Tests first, with the three forms", () => {
  const t = read("templates/SPEC.md");
  const at = (h: string) => t.indexOf("\n## " + h);
  expect(at("Files")).toBeGreaterThan(-1);
  expect(at("Reuses")).toBeGreaterThan(at("Files"));
  expect(at("Tests first")).toBeGreaterThan(at("Reuses"));
  const section = t.slice(at("Reuses"), at("Tests first"));
  expect(section).toMatch(/^- `<[^>]+>` `<[^>]+>`/m); // a file and a name
  expect(section).toContain("Precedent:");
  expect(section).toContain("Nothing to reuse:");
});

// covers: chain/FRD-05/EX-5
test("the spec skill tells the writer to search for Reuses and names cause C-13", () => {
  const s = read("skills/spec/SKILL.md");
  expect(s).toContain("Reuses");
  expect(s).toContain("C-13");
});

// covers: chain/FRD-05/EX-9
test("the review skill names FR-CHAIN-05-5 and cause C-13 for code that repeats existing code", () => {
  const s = read("skills/review/SKILL.md");
  for (const id of ["FR-CHAIN-05-5", "C-13"]) expect(s).toContain(id);
});

// covers: chain/FRD-06/EX-7
test("the review skill names cause C-14 for a question put to the owner that research could answer", () => {
  expect(read("skills/review/SKILL.md")).toContain("C-14");
});

// covers: chain/FRD-06/EX-1
test("every template with an Open questions section shows the three answerer forms", () => {
  const withSection = readdirSync(join(ROOT, "templates")).filter((f) => /^## .*Open questions/m.test(read("templates/" + f)));
  expect(withSection.length).toBeGreaterThanOrEqual(5);
  for (const f of withSection) {
    const t = read("templates/" + f);
    const section = t.slice(t.search(/^## .*Open questions/m)).split(/\n## /)[0];
    expect([f, section.includes("(Owner:")]).toEqual([f, true]);
    expect([f, section.includes("(Research)")]).toEqual([f, true]);
    expect([f, section.includes("(Lead)")]).toEqual([f, true]);
  }
});

// covers: chain/FRD-06/EX-1
test("the shared skill has the Asking the owner rule", () => {
  const s = read("skills/scriptorium/SKILL.md");
  expect(s).toContain("Asking the owner");
  for (const form of ["(Owner:", "(Research)", "(Lead)"]) expect(s).toContain(form);
});

// SPEC-02-9: the fix skill's diagnosis steps, in order. missing() names each step not found after the one before it.
const STEPS: [string, RegExp][] = [
  ["a command that reproduces the symptom", /reproduc/i],
  ["three to five causes", /three to five causes/i],
  ["a prediction for each cause", /prediction/i],
  ["one variable at a time", /one variable at a time/i],
  ["the regression test watched failing", /watched failing/i],
];
function missing(text: string): string[] {
  const out: string[] = [];
  let from = 0;
  for (const [name, re] of STEPS) {
    const m = re.exec(text.slice(from));
    if (m) from += m.index + m[0].length;
    else out.push(name);
  }
  return out;
}

// covers: chain/FRD-02/EX-46
test("EX-46: the fix skill holds the four diagnosis steps in order", () => {
  expect(missing(read("skills/fix/SKILL.md"))).toEqual([]);
});

// covers: chain/FRD-02/EX-46
test("EX-46: the check of the order fails when the steps come out of order", () => {
  const backwards = STEPS.map(([n]) => n)
    .reverse()
    .map((n, i) => ["watched failing", "one variable at a time", "prediction", "three to five causes", "reproduces"][i] + " " + n)
    .join("\n");
  expect(missing(backwards).length).toBeGreaterThan(0);
});

// covers: chain/FRD-02/EX-48
test("EX-48: a copy of the fix skill without the watched failing step fails and names it", () => {
  const skill = read("skills/fix/SKILL.md");
  expect(missing(skill)).toEqual([]); // the copy below is the one thing that changes
  const copy = skill
    .split("\n")
    .filter((l) => !/watched failing/i.test(l))
    .join("\n");
  expect(missing(copy)).toEqual(["the regression test watched failing"]);
});

// covers: chain/FRD-02/EX-44
test("EX-44: the invariant skill has the pass that lists assumed invariants, writes INVARIANTS rows and names the counterexample", () => {
  const s = read("skills/invariant/SKILL.md");
  const at = s.search(/^#+ .*Find the invariants the code assumes/m);
  expect(at).toBeGreaterThan(-1);
  const section = s.slice(at + 1).split(/\n## /)[0];
  expect(section).toMatch(/assum/i);
  expect(section).toContain("INVARIANTS");
  expect(section).toContain("counterexample");
});

// SPEC-02-11: one paragraph of the skill says where the expected value of a test comes from.
const paras = (p: string) => read(p).split(/\n\s*\n/);
const sourceRule = (p: string, ...also: RegExp[]) => paras(p).filter((x) => [/expected value/i, /literal/i, /FRD example/i, ...also].every((re) => re.test(x)));

// covers: chain/FRD-02/EX-45
test("EX-45: the spec skill and the review skill refuse a computed expected value and name the literal and the FRD example", () => {
  for (const p of ["skills/spec/SKILL.md", "skills/review/SKILL.md"]) expect([p, sourceRule(p, /never|refus|fail|not from/i).length > 0]).toEqual([p, true]);
});

// covers: chain/FRD-02/EX-47
test("EX-47: the review skill accepts a test whose expected value is a literal or the FRD example", () => {
  expect(sourceRule("skills/review/SKILL.md", /accept/i).length).toBeGreaterThan(0);
});

// covers: chain/FRD-13/EX-14
test("EX-14: the status skill tells the agent to read the changes of a spec suspect by a row, to answer still fits or does not fit, and to leave the clear or the fix to the owner", () => {
  const found = paras("skills/status/SKILL.md").filter((x) => [/drift\.ts changes/, /still fits/i, /does not fit/i, /\bowner\b/i, /\bclear\b/i, /\bfix/i].every((re) => re.test(x)));
  expect(found.length).toBeGreaterThan(0);
});
