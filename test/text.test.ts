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

// SPEC-15-6 (REQ-43): the spec skill asks for thin vertical slices, a refactor first and a Blocked by line; the template holds the line.
const REFACTOR_FIRST = "A refactor that makes the change easy is a spec of its own and comes first.";
const thinSliceMissing = (skill: string) =>
  [
    ["a spec is a thin vertical slice", /thin vertical slice/i],
    ["a spec can be shown alone", /shown alone/i],
    ["a spec fits one fresh context", /one fresh context/i],
    ["a refactor that makes the change easy is a spec of its own and comes first", /refactor[^.]*\bspec of its own\b[^.]*\bcomes first\b/i],
  ].flatMap(([name, re]) => ((re as RegExp).test(skill) ? [] : [name as string]));

// covers: chain/FRD-15/EX-21
test("EX-21: the spec skill says a spec is a thin vertical slice, shown alone, in one fresh context, and a refactor comes first as a spec of its own", () => {
  const skill = read("skills/spec/SKILL.md");
  expect(thinSliceMissing(skill)).toEqual([]);
  expect(skill).toContain("Blocked by:"); // each spec names what it is blocked by
  const split = skill.slice(skill.search(/^## 2\. Split/m), skill.search(/^## 3\. /m));
  expect(thinSliceMissing(split)).toEqual([]); // the sentences are in the Split section
});

// covers: chain/FRD-15/EX-22
test("EX-22: the spec template holds the Blocked by line in its header, under Fix of", () => {
  const t = read("templates/SPEC.md");
  const lines = t.split(/\r?\n/);
  const head = lines.slice(
    0,
    lines.findIndex((l) => l.startsWith("## ")),
  );
  const fix = head.findIndex((l) => l.startsWith("Fix of:"));
  expect(fix).toBeGreaterThan(-1);
  expect(head[fix + 1]).toMatch(/^Blocked by: none \| SPEC-NN-k/);
});

// covers: chain/FRD-15/EX-23
test("EX-23: a copy of the spec skill without the refactor-first sentence fails and names it", () => {
  const skill = read("skills/spec/SKILL.md");
  expect(skill).toContain(REFACTOR_FIRST); // the copy below changes only this sentence
  expect(thinSliceMissing(skill)).toEqual([]);
  const copy = skill.replace(REFACTOR_FIRST, "");
  expect(copy).not.toBe(skill);
  expect(thinSliceMissing(copy)).toEqual(["a refactor that makes the change easy is a spec of its own and comes first"]);
});

// SPEC-16-2 (REQ-48): the changes job of the CI workflow runs the format check. Returns the missing parts, [] when the step is there.
const FORMAT_WAIT_RUN = "run: bun scripts/format-wait.ts .";
function formatWaitStep(text: string): string[] {
  const t = text.replace(/\r\n/g, "\n");
  const start = t.indexOf("\n  changes:");
  if (start < 0) return ["the changes job has no step running bun scripts/format-wait.ts"];
  const rest = t.slice(start + 1);
  const next = rest.slice(1).search(/\n  [A-Za-z][\w-]*:/);
  const job = next < 0 ? rest : rest.slice(0, next + 1);
  return job.split("\n").some((l) => l.trim() === FORMAT_WAIT_RUN) ? [] : ["the changes job has no step running bun scripts/format-wait.ts"];
}

// covers: chain/FRD-16/EX-7
test("EX-7: the changes job runs bun scripts/format-wait.ts on every pull request and push to main and develop", () => {
  const ci = read(".github/workflows/ci.yml");
  expect(formatWaitStep(ci)).toEqual([]);
  const on = ci.replace(/\r\n/g, "\n").split("\njobs:")[0]!;
  expect(on).toContain("pull_request:");
  expect(on).toMatch(/push:\n\s+branches: \[main, develop\]/);
});

// covers: chain/FRD-16/EX-8
test("EX-8: a copy of the workflow without the step fails and names it", () => {
  const ci = read(".github/workflows/ci.yml");
  const copy = ci
    .replace(/\r\n/g, "\n")
    .split("\n")
    .filter((l) => l.trim() !== FORMAT_WAIT_RUN)
    .join("\n");
  expect(formatWaitStep(copy)).toEqual(["the changes job has no step running bun scripts/format-wait.ts"]);
  // the step in another job does not count
  const elsewhere = "on:\n  pull_request:\njobs:\n  changes:\n    steps:\n      - id: diff\n  test:\n    steps:\n      - " + FORMAT_WAIT_RUN + "\n";
  expect(formatWaitStep(elsewhere)).toEqual(["the changes job has no step running bun scripts/format-wait.ts"]);
  const inside = "on:\n  pull_request:\njobs:\n  changes:\n    steps:\n      - id: diff\n      - name: x\n        " + FORMAT_WAIT_RUN + "\n  test:\n    steps:\n      - run: bun test\n";
  expect(formatWaitStep(inside)).toEqual([]);
});

// chain skills that already carry the block; each later spec adds names
const WITH_BLOCK = ["request", "ops", "review"];

function ifItFails(text: string): string[] {
  const lines = text.replace(/\r\n/g, "\n").split("\n");
  let last = -1;
  for (let i = 0; i < lines.length; i++) if (lines[i]!.startsWith("## ")) last = i;
  if (last < 0 || lines[last] !== "## If it fails") return ["no final '## If it fails' section"];
  const body = lines.slice(last + 1).filter((l) => l.trim() !== "");
  const fails: string[] = [];
  if (body.length < 1 || body.length > 3) fails.push(`the block has ${body.length} lines, expected 1 to 3`);
  if (!body.join("\n").includes("/scriptorium:feedback")) fails.push("the block does not point to /scriptorium:feedback");
  return fails;
}

// covers: ops/REQ-57/FB-1
test("FB-1: the feedback skill documents agent-feedback, duplicates, the owner and R-n", () => {
  const t = read("skills/feedback/SKILL.md").replace(/\r\n/g, "\n");
  for (const w of ["R-n", "agent-feedback", "duplicate", "owner"]) expect(t).toContain(w);
  expect(t).toMatch(/^---\nname: feedback\n/);
});

// covers: ops/REQ-57/FB-3
test("FB-3: each chain skill in WITH_BLOCK ends with the 'If it fails' block pointing to /scriptorium:feedback", () => {
  for (const name of WITH_BLOCK) {
    expect(ifItFails(read("skills/" + name + "/SKILL.md"))).toEqual([]);
  }
});

// covers: ops/REQ-57/FB-3
test("FB-3: a short literal skill with a 2-line block pointing to /scriptorium:feedback passes", () => {
  const good = "# T\n\nbody\n\n## If it fails\nRun /scriptorium:feedback.\nReport what you tried.\n";
  expect(ifItFails(good)).toEqual([]);
});

// covers: ops/REQ-57/FB-3
test("FB-3: mutants of a good literal skill fail for a missing block, a 4-line block and a block not pointing to feedback", () => {
  const base = "# T\n\nbody\n\n## If it fails\nRun /scriptorium:feedback.\nReport what you tried.\n";
  const before = base.slice(0, base.indexOf("## If it fails"));
  expect(ifItFails(base)).toEqual([]);
  const removed = before;
  expect(ifItFails(removed)).toEqual(["no final '## If it fails' section"]);
  const four = before + "## If it fails\none\n/scriptorium:feedback\ntwo\nthree\n";
  expect(ifItFails(four)).toEqual(["the block has 4 lines, expected 1 to 3"]);
  const noPoint = before + "## If it fails\njust try again.\n";
  expect(ifItFails(noPoint)).toEqual(["the block does not point to /scriptorium:feedback"]);
});
