import { test, expect } from "bun:test";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { frdIds, waivers, scanTags, traceFails, traceReport } from "../scripts/trace.ts";

// Tags are built here so this file's own fixtures are not scanned as real tags.
const cov = (...s: string[]) => s.map((x) => "cov" + "ers: " + x).join("\n");
const waive = (s: string) => "uncovered: " + s;

const frdText = (status: string, rows: string, extra = "") => "# FRD-01: x\n\nStatus: " + status + "\n\n| Example | Rule |\n|---|---|\n" + rows + "\n\n" + extra + "\n";

// One slice "chain" with FRD-01 defining the given rows; tests dir holds the given files.
function fixture(status: string, rows: string, tests: Record<string, string>, extra = "", more: Record<string, string> = {}, pin = true) {
  const root = mkdtempSync(join(tmpdir(), "trace-"));
  const docs = join(root, "docs"),
    t = join(root, "test");
  mkdirSync(join(docs, "chain", "frd"), { recursive: true });
  mkdirSync(t);
  if (pin) mkdirSync(join(root, ".scriptorium")), writeFileSync(join(root, ".scriptorium", "config.json"), '{"format":2}');
  writeFileSync(join(docs, "chain", "frd", "FRD-01-x.md"), frdText(status, rows, extra));
  for (const [p, c] of Object.entries(more)) {
    mkdirSync(dirname(join(docs, p)), { recursive: true }), writeFileSync(join(docs, p), c);
  }
  for (const [n, c] of Object.entries(tests)) writeFileSync(join(t, n), c);
  return { docs, t };
}
const run = (f: { docs: string; t: string }) => traceFails(f.docs, [f.t]);
const ROWS = "| EX-1 | a |\n| EX-2 | b |";
const APPROVED = "Approved (2026-11-21)";
// D-37: an Approved spec that rests on FRD-01 and quotes the given rows.
const spec = (status: string, rows: string, rests = "../frd/FRD-01-x.md") => "# SPEC-01-1: x\n\nStatus: " + status + "\nRests on: " + rests + "\n\n## Summary\n\nx\n\n## Rows\n\n" + rows + "\n\n## Files\n";
const QUOTE = (rows: string, status = APPROVED) => ({ "chain/specs/SPEC-01-1-x.md": spec(status, rows) });

test("ids come from the rows of EX, DT, ST and INV tables only", () => {
  const t = "| EX-1 | a |\n| RULE-1 | b |\n| DT-2 | c |\n| ST-3 | d |\n| INV-4 | e |\n- **AC-1** (EX-9): text\nEX-7 in prose";
  expect(frdIds(t)).toEqual(["EX-1", "DT-2", "ST-3", "INV-4"]);
});

test("waivers: a line of the FRD gives id and reason; a table cell quoting one is not a waiver", () => {
  const t = "- " + waive("EX-3 needs a real clock") + "\n" + waive("EX-4") + "\n| EX-5 | " + waive("EX-6 no") + " |";
  expect(waivers(t)).toEqual({ "EX-3": "needs a real clock", "EX-4": "" });
});

test("scanTags reads tags in any file, with or without the slice, several per line", () => {
  const f = fixture(APPROVED, ROWS, { "a.ts": "// " + cov("FRD-01/EX-1") + " and " + "cov" + "ers: chain/FRD-01/EX-2", "b.py": "# " + cov("FRD-01/DT-1") });
  expect(scanTags(f.t).map((x) => [x.slice, x.frd, x.id])).toEqual([
    [undefined, "FRD-01", "EX-1"],
    ["chain", "FRD-01", "EX-2"],
    [undefined, "FRD-01", "DT-1"],
  ]);
});

// covers: chain/FRD-01/EX-13
test("EX-13: every defined example tagged passes", () => {
  const f = fixture(APPROVED, ROWS, { "a.ts": cov("FRD-01/EX-1", "FRD-01/EX-2") });
  expect(run(f).fails).toEqual([]);
});

// covers: chain/FRD-01/EX-14
test("EX-14: a tag for an id no FRD defines fails as dead and names the file", () => {
  const f = fixture(APPROVED, ROWS, { "a.ts": cov("FRD-01/EX-1", "FRD-01/EX-2", "FRD-01/EX-9"), "b.ts": cov("FRD-07/EX-1") });
  const fails = run(f).fails;
  expect(fails.some((x) => x.startsWith("dead tag FRD-01/EX-9") && x.includes("a.ts"))).toBe(true);
  expect(fails.some((x) => x.startsWith("dead tag FRD-07/EX-1") && x.includes("b.ts"))).toBe(true);
  expect(fails.length).toBe(2);
});

// covers: chain/FRD-01/EX-15
test("EX-15: an approved example with no tag fails as uncovered; a draft FRD does not", () => {
  const tests = { "a.ts": cov("FRD-01/EX-1") };
  expect(run(fixture(APPROVED, ROWS, tests, "", QUOTE(ROWS))).fails.map((x) => x.split(" (")[0])).toEqual(["uncovered: FRD-01/EX-2"]);
  expect(run(fixture("Draft", ROWS, tests)).fails).toEqual([]);
});

// covers: chain/FRD-01/EX-16
test("EX-16: a waiver with a reason in the FRD passes", () => {
  const f = fixture(APPROVED, ROWS, { "a.ts": cov("FRD-01/EX-1") }, "- " + waive("EX-2 needs a real clock"));
  expect(run(f).fails).toEqual([]);
});

// covers: chain/FRD-01/EX-17
test("EX-17: a waiver with no reason fails", () => {
  const f = fixture(APPROVED, ROWS, { "a.ts": cov("FRD-01/EX-1") }, "- " + waive("EX-2"));
  expect(run(f).fails).toEqual(["waiver without a reason: FRD-01/EX-2"]);
});

// covers: chain/FRD-01/EX-22
// covers: chain/FRD-01/EX-23
test("EX-22, EX-23: a short tag is ambiguous when two slices share the FRD number; a prefixed tag resolves", () => {
  const more = { "other/frd/FRD-01-y.md": frdText(APPROVED, "| EX-1 | z |") };
  const tests = { "a.ts": cov("FRD-01/EX-1", "FRD-01/EX-2") };
  const amb = run(fixture(APPROVED, ROWS, tests, "", more)).fails;
  expect(amb.some((x) => x.includes("write chain/FRD-01/EX-1 or other/FRD-01/EX-1"))).toBe(true);
  expect(amb.filter((x) => x.startsWith("ambiguous tag FRD-01/EX-1")).length).toBe(1);
  const ok = fixture(APPROVED, ROWS, { "a.ts": cov("chain/FRD-01/EX-1", "chain/FRD-01/EX-2", "other/FRD-01/EX-1") }, "", more);
  expect(run(ok).fails).toEqual([]);
  expect(run(fixture(APPROVED, ROWS, { "a.ts": cov("nope/FRD-01/EX-1", "FRD-01/EX-2") })).fails.some((x) => x.startsWith("dead tag nope/FRD-01/EX-1"))).toBe(true);
});

// covers: chain/FRD-02/EX-16
// covers: chain/FRD-02/DT-3
test("a superseded FRD is skipped: no coverage demanded, its tags are not dead, nothing is noted", () => {
  const rows = ROWS + "\n| DT-1 | c |";
  const live = fixture(APPROVED, rows, { "a.ts": cov("FRD-01/EX-1", "FRD-01/EX-2") });
  expect(run(live).fails).toEqual([]);
  const sup = fixture("Superseded by ../PRD.md (2026-11-21)", rows, { "a.ts": cov("FRD-01/EX-9") });
  expect(run(sup)).toEqual({ fails: [], notes: [], warnings: [] });
  const mutant = fixture("Draft", rows, { "a.ts": cov("FRD-01/EX-9") });
  expect(run(mutant).fails.some((f) => f.includes("dead tag"))).toBe(true);
});

// covers: chain/FRD-02/EX-21
test("failures name paths with forward slashes only", () => {
  const f = fixture(APPROVED, ROWS, { "a.ts": cov("FRD-01/EX-1", "FRD-01/EX-9") }, "", QUOTE(ROWS));
  const out = run(f);
  expect(out.fails.length).toBeGreaterThan(1);
  expect(out.fails.some((x) => x.includes("chain/frd/FRD-01-x.md"))).toBe(true);
  expect(out.fails.join("\n")).not.toContain("\\");
  expect(run(fixture(APPROVED, ROWS + "\n| DT-1 | c |", { "a.ts": cov("FRD-01/EX-1", "FRD-01/EX-2") })).notes.join("")).not.toContain("\\");
});

test("DT ids are reported, never failed", () => {
  const f = fixture(APPROVED, ROWS + "\n| DT-1 | c |", { "a.ts": cov("FRD-01/EX-1", "FRD-01/EX-2") });
  const r = run(f);
  expect(r.fails).toEqual([]);
  expect(r.notes.some((n) => n.includes("FRD-01/DT-1"))).toBe(true);
});

test("mutant: deleting a tag or renaming an id turns a pass into a fail", () => {
  const good = { "a.ts": cov("FRD-01/EX-1", "FRD-01/EX-2") };
  expect(run(fixture(APPROVED, ROWS, good)).fails).toEqual([]);
  expect(run(fixture(APPROVED, ROWS, { "a.ts": cov("FRD-01/EX-1") }, "", QUOTE(ROWS))).fails.length).toBe(1);
  const renamed = "| EX-1 | a |\n| EX-3 | b |";
  expect(run(fixture(APPROVED, renamed, good, "", QUOTE(renamed))).fails.length).toBe(2); // EX-2 dead, EX-3 uncovered
});

test("CLI: exit 0 on pass, 1 on fail, 2 on usage", async () => {
  const f = fixture(APPROVED, ROWS, { "a.ts": cov("FRD-01/EX-1", "FRD-01/EX-2") });
  const code = async (...a: string[]) => await Bun.spawn(["bun", "scripts/trace.ts", ...a], { stdout: "ignore", stderr: "ignore" }).exited;
  expect(await code(f.docs, f.t)).toBe(0);
  const bad = fixture(APPROVED, ROWS, { "a.ts": cov("FRD-01/EX-1") }, "", QUOTE(ROWS)); // the spec is started (EX-1 tagged) and EX-2 is untagged
  expect(await code(bad.docs, bad.t)).toBe(1);
  const pending = fixture(APPROVED, ROWS, {}, "", QUOTE(ROWS)); // the spec is not started: no tag at all
  expect(await code(pending.docs, pending.t)).toBe(0);
  expect(await code(f.docs)).toBe(2);
  expect(await code(f.docs, join(f.t, "missing"))).toBe(2);
});

test("a waiver naming an id the FRD does not define fails", () => {
  const f = fixture(APPROVED, ROWS, { "a.ts": cov("FRD-01/EX-1", "FRD-01/EX-2") }, "- " + waive("EX-9 no such example"));
  expect(run(f).fails).toEqual(["waiver for an id the FRD does not define: FRD-01/EX-9"]);
});

// D-37: approve first, build after. An untagged row fails only when an Approved spec that quotes it is started.
const ROWS4 = "| EX-1 | a |\n| EX-2 | b |\n| EX-3 | c |\n| EX-4 | d |";

test("D-37: with no tag at all, every row of an approved FRD is a pending note, even when specs quote it", () => {
  const r = run(fixture(APPROVED, ROWS4 + "\n| ST-1 | e |\n| INV-1 | f |", {}, "", QUOTE(ROWS4)));
  expect(r.fails).toEqual([]);
  expect(r.notes.map((n) => n.split(" (")[0])).toEqual(["pending: FRD-01/EX-1", "pending: FRD-01/EX-2", "pending: FRD-01/EX-3", "pending: FRD-01/EX-4", "pending: FRD-01/ST-1", "pending: FRD-01/INV-1"]);
  expect(r.notes[0]).toContain("no started Approved spec quotes it");
});

test("D-37: once one row of a spec is tagged, its other untagged rows fail; the rows of no started spec stay pending", () => {
  const more = QUOTE("| EX-1 | a |\n| EX-2 | b |");
  const r = run(fixture(APPROVED, ROWS4, { "a.ts": cov("FRD-01/EX-1") }, "", more));
  expect(r.fails.map((x) => x.split(" (")[0])).toEqual(["uncovered: FRD-01/EX-2"]);
  expect(r.notes.map((n) => n.split(" (")[0])).toEqual(["pending: FRD-01/EX-3", "pending: FRD-01/EX-4"]);
});

test("D-37: a spec that quotes one row alone is never started by that row, and a tag on a row it does not quote starts nothing", () => {
  const r = run(fixture(APPROVED, ROWS4, { "a.ts": cov("FRD-01/EX-1") }, "", QUOTE("| EX-2 | b |")));
  expect(r.fails).toEqual([]);
  expect(r.notes.length).toBe(3);
});

test("D-37: a row quoted by two specs fails when either is started", () => {
  const more = { ...QUOTE("| EX-1 | a |\n| EX-2 | b |"), "chain/specs/SPEC-01-2-y.md": spec(APPROVED, "| EX-2 | b |\n| EX-3 | c |") };
  const r = run(fixture(APPROVED, ROWS4, { "a.ts": cov("FRD-01/EX-3") }, "", more));
  expect(r.fails.map((x) => x.split(" (")[0])).toEqual(["uncovered: FRD-01/EX-2"]);
});

test("D-37: a Draft spec, a Superseded spec and a spec resting on a TP are never started", () => {
  const more = {
    "chain/specs/SPEC-01-1-x.md": spec("Draft", "| EX-1 | a |\n| EX-2 | b |"),
    "chain/specs/SPEC-01-2-y.md": spec("Superseded by ../specs/SPEC-01-1-x.md (2026-11-25)", "| EX-1 | a |\n| EX-3 | c |"),
    "chain/specs/SPEC-01-3-z.md": spec(APPROVED, "| EX-1 | a |\n| EX-4 | d |", "../tp/TP-01-x.md"),
  };
  const r = run(fixture(APPROVED, ROWS4, { "a.ts": cov("FRD-01/EX-1") }, "", more));
  expect(r.fails).toEqual([]);
  expect(r.notes.length).toBe(3);
});

test("D-37: a waiver silences a row of a started spec, a bad waiver still fails, and a draft or superseded FRD has no pending notes", () => {
  const more = QUOTE("| EX-1 | a |\n| EX-2 | b |");
  const tagged = { "a.ts": cov("FRD-01/EX-1") };
  expect(run(fixture(APPROVED, ROWS4, tagged, "- " + waive("EX-2 needs a real clock"), more)).fails).toEqual([]);
  expect(run(fixture(APPROVED, ROWS4, tagged, "- " + waive("EX-2"), more)).fails).toEqual(["waiver without a reason: FRD-01/EX-2"]);
  expect(run(fixture("Draft", ROWS4, {}, "", more)).notes).toEqual([]);
  expect(run(fixture("Superseded by ../x.md (2026-11-25)", ROWS4, {}, "", more)).notes).toEqual([]);
});

test("D-37: a dead tag, or a tag for another FRD, does not start a spec", () => {
  const more = QUOTE("| EX-1 | a |\n| EX-2 | b |");
  const dead = run(fixture(APPROVED, ROWS4, { "a.ts": cov("FRD-01/EX-9") }, "", more));
  expect(dead.fails.some((x) => x.includes("dead tag FRD-01/EX-9"))).toBe(true);
  expect(dead.fails.some((x) => x.includes("uncovered"))).toBe(false);
  const other = run(fixture(APPROVED, ROWS4, { "a.ts": cov("FRD-02/EX-1") }, "", { ...more, "chain/frd/FRD-02-y.md": frdText(APPROVED, "| EX-1 | z |") }));
  expect(other.fails.some((x) => x.includes("FRD-01/EX"))).toBe(false);
});

// covers: chain/FRD-03/EX-8
test("EX-8: an uncovered example only warns under format 1 and fails under format 2", () => {
  const tests = { "a.ts": cov("FRD-01/EX-1") };
  const r = run(fixture(APPROVED, ROWS, tests, "", QUOTE(ROWS), false));
  expect(r.fails).toEqual([]);
  expect(r.warnings.map((x) => x.replace(/ \(chain.*/, ""))).toEqual(["WARN (format 2): uncovered: FRD-01/EX-2"]);
  expect(run(fixture(APPROVED, ROWS, tests, "", QUOTE(ROWS))).fails.length).toBe(1);
});

// covers: chain/FRD-03/EX-20
test("EX-20: a dead tag only warns under format 1 and fails under format 2", () => {
  const tests = { "a.ts": cov("FRD-01/EX-1", "FRD-01/EX-2", "FRD-01/EX-9") };
  const r = run(fixture(APPROVED, ROWS, tests, "", {}, false));
  expect(r.fails).toEqual([]);
  expect(r.warnings.join("\n")).toContain("WARN (format 2): dead tag");
  expect(run(fixture(APPROVED, ROWS, tests)).fails.length).toBe(1);
});

// SPEC-01-2 (D-42): once every approved spec resting on an FRD is built, an untagged row fails. Format 6 carries the rule.
const ROWS3 = "| EX-1 | a |\n| EX-2 | b |\n| EX-3 | c |";
const at = (f: { docs: string; t: string }, pin: number) => traceFails(f.docs, [f.t], pin);
const head = (xs: string[]) => xs.map((x) => x.replace(/ \(chain.*/, ""));
const one = (extra = "", rows = ROWS3) => fixture(APPROVED, rows, { "a.ts": cov("FRD-01/EX-1") }, extra, QUOTE("| EX-1 | a |"));

// covers: chain/FRD-01/EX-35
test("EX-35: every spec built, so the untagged rows fail as uncovered and print no pending note", () => {
  const r = at(one(), 6);
  expect(head(r.fails)).toEqual(["uncovered: FRD-01/EX-2", "uncovered: FRD-01/EX-3"]);
  expect(r.notes.filter((n) => n.startsWith("pending"))).toEqual([]);
});

// covers: chain/FRD-01/EX-36
test("EX-36: a second spec not built keeps the untagged rows pending", () => {
  const more = { ...QUOTE("| EX-1 | a |"), "chain/specs/SPEC-01-2-y.md": spec(APPROVED, "| EX-2 | b |") };
  const r = at(fixture(APPROVED, ROWS3, { "a.ts": cov("FRD-01/EX-1") }, "", more), 6);
  expect(r.fails).toEqual([]);
  expect(r.notes.map((n) => n.split(" (")[0])).toEqual(["pending: FRD-01/EX-2", "pending: FRD-01/EX-3"]);
});

// covers: chain/FRD-01/EX-37
test("EX-37: a waived row does not fail when the rest do", () => {
  expect(head(at(one("- " + waive("EX-3 needs a real clock")), 6).fails)).toEqual(["uncovered: FRD-01/EX-2"]);
});

// covers: chain/FRD-01/EX-38
test("EX-38: a DT row is noted and never fails, while the other rows fail", () => {
  const r = at(one("", ROWS3 + "\n| DT-1 | d |"), 6);
  expect(head(r.fails)).toEqual(["uncovered: FRD-01/EX-2", "uncovered: FRD-01/EX-3"]);
  expect(r.notes.some((n) => n.startsWith("untagged: FRD-01/DT-1"))).toBe(true);
});

// covers: chain/FRD-01/EX-41
test("EX-41: under a pin before format 6 the two failures are warnings and the scan passes", () => {
  const r = at(one(), 5);
  expect(r.fails).toEqual([]);
  expect(head(r.warnings)).toEqual(["WARN (format 6): uncovered: FRD-01/EX-2", "WARN (format 6): uncovered: FRD-01/EX-3"]);
});

// SPEC-01-3: the trace report
// covers: chain/FRD-01/EX-39
test("EX-39: the report names each file with the ids it tags, and counts the rows with no tag", () => {
  const f = fixture(APPROVED, ROWS3, { "a.test.ts": cov("FRD-01/EX-1"), "b.test.ts": cov("FRD-01/EX-2") });
  const lines = traceReport(f.docs, [f.t]);
  const a = lines.filter((l) => l.includes("a.test.ts")),
    b = lines.filter((l) => l.includes("b.test.ts"));
  expect(a.length).toBe(1);
  expect(a[0]).toMatch(/^FRD-01 .*a\.test\.ts: EX-1$/);
  expect(b.length).toBe(1);
  expect(b[0]).toMatch(/^FRD-01 .*b\.test\.ts: EX-2$/);
  expect(lines).toContain("FRD-01: 1 untagged");
});

// covers: chain/FRD-01/EX-40
test("EX-40: nothing tagged gives only the count line, and the exit code is the one without the report", async () => {
  const f = fixture(APPROVED, "| EX-1 | a |\n| EX-2 | b |", { "a.test.ts": "// nothing\n" }, "", QUOTE("| EX-1 | a |\n| EX-2 | b |"));
  expect(traceReport(f.docs, [f.t])).toEqual(["FRD-01: 2 untagged"]);
  const cli = async (...a: string[]) => {
    const p = Bun.spawn(["bun", join(import.meta.dir, "..", "scripts", "check.ts"), "trace", dirname(f.docs), f.t, ...a], { stdout: "pipe", stderr: "ignore" });
    return { code: await p.exited, out: await new Response(p.stdout).text() };
  };
  const plain = await cli(),
    rep = await cli("--report");
  expect(rep.code).toBe(plain.code);
  expect(rep.out).toContain("FRD-01: 2 untagged");
  expect(rep.out).not.toMatch(/^FRD-01 \S.*:/m);
});

// SPEC-02-8 (D-51): a built spec with a "Fix of:" line needs a property test. Format 6 carries the rule.
const prop = (...s: string[]) => s.map((x) => "prop" + "erty: " + x).join("\n");
const fixSpec = (rows: string) => spec(APPROVED, rows).replace("\n\n## Summary", "\nFix of: REQ-7\n\n## Summary");
const ROW1 = "| EX-1 | a |";
const fix = (tests: Record<string, string>, rows = ROW1, specText = fixSpec(rows)) => fixture(APPROVED, rows, tests, "", { "chain/specs/SPEC-01-1-x.md": specText });
const noProp = (xs: string[]) => xs.filter((x) => x.includes("no property test"));

// covers: chain/FRD-02/EX-39
test("EX-39: a built fix spec whose rows carry a covers tag only fails, naming the spec and 'no property test'", () => {
  const r = at(fix({ "a.ts": cov("FRD-01/EX-1") }), 6);
  expect(r.fails.length).toBe(1);
  expect(r.fails[0]).toContain("SPEC-01-1");
  expect(r.fails[0]).toContain("no property test");
});

// covers: chain/FRD-02/EX-40
test("EX-40: a property tag on one of its rows passes the fix spec", () => {
  const r = at(fix({ "a.ts": cov("FRD-01/EX-1") + "\n" + prop("FRD-01/EX-1") }), 6);
  expect(r.fails).toEqual([]);
});

// covers: chain/FRD-02/EX-41
test("EX-41: a spec with no Fix of line is not held to the rule", () => {
  const r = at(fix({ "a.ts": cov("FRD-01/EX-1") }, ROW1, spec(APPROVED, ROW1)), 6);
  expect(r.fails).toEqual([]);
  expect(noProp(r.warnings)).toEqual([]);
});

// covers: chain/FRD-02/EX-42
test("EX-42: a fix spec not built reports no property failure; the pending rules decide", () => {
  const rows = ROW1 + "\n| EX-2 | b |";
  const r = at(fix({ "a.ts": cov("FRD-01/EX-1") }, rows), 6);
  expect(noProp(r.fails)).toEqual([]);
  expect(head(r.fails)).toEqual(["uncovered: FRD-01/EX-2"]);
});

// covers: chain/FRD-02/EX-43
test("EX-43: under a pin before format 6 the failure is a warning and the scan passes", () => {
  const r = at(fix({ "a.ts": cov("FRD-01/EX-1") }), 5);
  expect(r.fails).toEqual([]);
  expect(noProp(r.warnings).length).toBe(1);
  expect(noProp(r.warnings)[0]).toContain("WARN (format 6)");
});

// covers: chain/FRD-02/EX-39
test("EX-39: a property tag on a row the fix spec does not quote does not satisfy it", () => {
  const rows = ROW1 + "\n| EX-2 | b |";
  const r = at(fix({ "a.ts": cov("FRD-01/EX-1") + "\n" + prop("FRD-01/EX-2") }, rows, fixSpec(ROW1)), 6);
  expect(noProp(r.fails).length).toBe(1);
  expect(noProp(r.fails)[0]).toContain("SPEC-01-1");
});

// SPEC-14-3 (REQ-47): trace with no folder reads the list of test files from format 6. Format 6 is not released (NEWEST is 5), so those runs raise NEWEST to 6 in an in-memory copy of format.ts.
const NEWEST_6 = String.raw`import { plugin } from "bun";
plugin({
  name: "newest-6",
  setup(build) {
    build.onLoad({ filter: /scripts.format\.ts$/ }, async (args) => {
      const src = (await Bun.file(args.path).text()).replace(/^#![^\n]*\n/, "");
      if (!/NEWEST = \d+/.test(src)) throw new Error("NEWEST not found");
      return { contents: src.replace(/NEWEST = \d+/, "NEWEST = 6"), loader: "ts" };
    });
  },
});
`;
// An approved FRD-01 with EX-1 and EX-2, and the given test files; the project is pinned to `pin`.
function project14(tests: Record<string, string>, pin: number, more: Record<string, string> = {}) {
  const root = mkdtempSync(join(tmpdir(), "trace14-"));
  const files: Record<string, string> = { "docs/chain/frd/FRD-01-x.md": frdText(APPROVED, ROWS), ".scriptorium/config.json": '{"format":' + pin + "}", ...more, ...tests };
  for (const [p, c] of Object.entries(files)) {
    mkdirSync(dirname(join(root, p)), { recursive: true });
    writeFileSync(join(root, p), c);
  }
  return root;
}
async function trace14(root: string, six: boolean, ...dirs: string[]) {
  const args: string[] = [];
  if (six) {
    const f = join(mkdtempSync(join(tmpdir(), "trace14-plug-")), "six.js");
    writeFileSync(f, NEWEST_6);
    args.push("--preload", f);
  }
  const p = Bun.spawn(["bun", ...args, join(import.meta.dir, "..", "scripts", "check.ts"), "trace", root, ...dirs], { cwd: root, stdout: "pipe", stderr: "pipe" });
  const [out, err, code] = await Promise.all([new Response(p.stdout).text(), new Response(p.stderr).text(), p.exited]);
  return { code, out: (out + err).replaceAll("\\", "/") };
}
const both = cov("FRD-01/EX-1", "FRD-01/EX-2");
const dead = cov("FRD-01/EX-1", "FRD-01/EX-2", "FRD-01/EX-99");

// covers: chain/FRD-14/EX-8
test("EX-8: at format 6 the tags in apps/x/test cover every approved example", async () => {
  const r = await trace14(project14({ "apps/x/test/a.test.ts": both }, 6), true);
  expect(r.code).toBe(0);
  expect(r.out).not.toContain("uncovered");
});

// covers: chain/FRD-14/EX-9
test("EX-9: at format 6 a dead tag in apps/x/test fails and is named", async () => {
  const r = await trace14(project14({ "apps/x/test/a.test.ts": dead }, 6), true);
  expect(r.code).toBe(1);
  expect(r.out).toContain("FAIL");
  expect(r.out).toContain("dead tag FRD-01/EX-99");
});

// covers: chain/FRD-14/EX-10
test("EX-10: at format 5 the same dead tag is a warning and trace passes", async () => {
  const r = await trace14(project14({ "apps/x/test/a.test.ts": dead, "test/a.test.ts": both }, 5), false);
  expect(r.code).toBe(0);
  expect(r.out).toContain("WARN (format 6)");
  expect(r.out).toContain("dead tag FRD-01/EX-99");
});

// covers: chain/FRD-14/EX-15
test("EX-15: with a folder given, trace reads only the files of that folder", async () => {
  const root = project14({ "apps/x/test/a.test.ts": dead, "test/a.test.ts": both }, 6);
  const r = await trace14(root, true, join(root, "test"));
  expect(r.code).toBe(0);
  expect(r.out).not.toContain("EX-99"); // the dead tag in apps/x/test is not read
});

// covers: chain/FRD-14/EX-16
test("EX-16: with only a root test folder, trace with no folder gives the output it gave with that folder", async () => {
  const root = project14({ "test/a.test.ts": cov("FRD-01/EX-1") }, 6); // EX-2 uncovered, so the output has a line to compare
  const [none, given] = [await trace14(root, true), await trace14(root, true, join(root, "test"))];
  expect(none).toEqual(given);
  expect(none.out).toContain("PASS");
});

// covers: chain/FRD-14/EX-8
test("EX-8: trace with no folder reads the nested test folders at every format, so a tag kept only there still covers its example", async () => {
  const tests = { "test/a.test.ts": cov("FRD-01/EX-1"), "apps/x/test/b.test.ts": cov("FRD-01/EX-2") }; // EX-2 is tagged only in a nested folder
  const specs = Object.fromEntries(Object.entries(QUOTE(ROWS)).map(([k, v]) => ["docs/" + k, v])); // a started spec quotes both rows, so an untagged one fails
  const [five, six] = [await trace14(project14(tests, 5, specs), false), await trace14(project14(tests, 6, specs), true)];
  for (const r of [five, six]) {
    expect(r.out).not.toContain("uncovered");
    expect(r.code).toBe(0);
  }
});

// covers: chain/FRD-14/EX-10
test("EX-10: a dead tag in a root tests/ folder is not outside the root test folders, so at format 5 it fails and is not a warning", async () => {
  const root = project14({ "tests/a.test.ts": dead }, 5);
  const r = await trace14(root, false);
  expect(r.code).toBe(1);
  expect(r.out).toContain("FAIL dead tag FRD-01/EX-99");
  expect(r.out).not.toContain("WARN (format 6)");
  const nested = await trace14(project14({ "apps/x/tests/a.test.ts": dead }, 5), false); // the same tag one level down is the warning
  expect(nested.code).toBe(0);
  expect(nested.out).toContain("WARN (format 6): dead tag FRD-01/EX-99");
});
