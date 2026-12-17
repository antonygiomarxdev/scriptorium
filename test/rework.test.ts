import { test, expect } from "bun:test";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { readQueue, reworkFails, reworkHistory, reworkNotes } from "../scripts/rework.ts";

// A project with docs/metrics/rework.md built from cause rows and finding rows, and optionally a checks table.
const cause = (id: string, step = "FRD", prevention = "none", since = "n/a") => "| " + id + " | " + step + " | some cause | 0 | " + prevention + " | " + since + " |";
const finding = (id: string, cs: string, date = "2026-11-20") => "| " + id + " | " + date + " | SPEC-01-1 | " + cs + " | what happened |";
const queue = (causes: string[], findings: string[]) =>
  "# Rework queue\n\nStatus: Draft\n\n## Causes\n\n| ID | Step | Cause | Open | Prevention | Since |\n|---|---|---|---|---|---|\n" + causes.join("\n") + "\n\n## Open findings\n\n| ID | Date | Change | Cause | Finding |\n|---|---|---|---|---|\n" + findings.join("\n") + "\n";
const checks = (...rows: string[]) => "# Checks\n\n| ID | Prevents | Command | Replay |\n|---|---|---|---|\n" + rows.join("\n") + "\n";
const PROVEN = "| CHECK-4 | x | `bun test` | `test/x.ts` |";
const NO_REPLAY = "| CHECK-4 | x | `bun test` |  |";

function project(files: Record<string, string>) {
  const root = mkdtempSync(join(tmpdir(), "scriptorium-rework-"));
  for (const [p, t] of Object.entries({ "docs/PRODUCT.md": "# P\n\nStatus: Draft\n", ...files })) {
    mkdirSync(join(root, p, ".."), { recursive: true });
    writeFileSync(join(root, p), t);
  }
  return root;
}
const rework = (log: string, extra: Record<string, string> = {}) => project({ "docs/metrics/rework.md": log, ...extra });
const fails = (root: string) => reworkFails(root).join("\n");
const cli = (root: string, ...a: string[]) => {
  const r = Bun.spawnSync([process.execPath, join(import.meta.dir, "..", "scripts", "check.ts"), ...a], { cwd: root });
  return { code: r.exitCode, out: r.stdout.toString() + r.stderr.toString() };
};

// covers: metrics/FRD-01/EX-1
test("EX-1: a finding with an empty Cause cell fails", () => {
  expect(fails(rework(queue([cause("C-1")], [finding("R-1", "")])))).toContain("R-1: no cause");
});

// covers: metrics/FRD-01/EX-2
test("EX-2: a finding naming a cause not in the list fails", () => {
  expect(fails(rework(queue([cause("C-1"), cause("C-2"), cause("C-3")], [finding("R-1", "C-9")])))).toContain("R-1: unknown cause C-9");
});

// covers: metrics/FRD-01/EX-3
test("EX-3: a finding naming a listed cause passes, and the queue reads back", () => {
  const root = rework(queue([cause("C-1")], [finding("R-1", "C-1")]));
  expect(reworkFails(root)).toEqual([]);
  const q = readQueue(root);
  expect(q).toBeDefined();
  expect(JSON.stringify(q)).toContain("R-1");
  expect(JSON.stringify(q)).toContain("C-1");
});

// covers: metrics/FRD-01/EX-13
test("EX-13: a project with no rework.md reports nothing about rework", () => {
  const root = project({});
  expect(readQueue(root)).toBeUndefined();
  expect(reworkFails(root)).toEqual([]);
  const r = cli(root, "status", ".");
  expect(r.code).toBe(0);
  expect(r.out.toLowerCase()).not.toContain("rework");
});

// covers: metrics/FRD-01/EX-4
// covers: metrics/FRD-01/EX-7
// covers: metrics/FRD-01/DT-1
test("EX-4, EX-7, DT-1: a cause with one open finding, or none, and no prevention passes", () => {
  expect(reworkFails(rework(queue([cause("C-1")], [finding("R-1", "C-1")])))).toEqual([]);
  expect(reworkFails(rework(queue([cause("C-1"), cause("C-2")], [finding("R-1", "C-1")])))).toEqual([]); // C-2 has none
  expect(reworkFails(rework(queue([cause("C-1")], [])))).toEqual([]);
});

// covers: metrics/FRD-01/EX-5
// covers: metrics/FRD-01/DT-2
test("EX-5, DT-2: two open findings of a cause with no prevention fail, naming both", () => {
  const r = fails(rework(queue([cause("C-1", "FRD")], [finding("R-1", "C-1"), finding("R-2", "C-1")])));
  expect(r).toContain("C-1 (FRD) found 2 times with no prevention: R-1, R-2");
});

// covers: metrics/FRD-01/EX-8
// covers: metrics/FRD-01/DT-3
test("EX-8, DT-3: a prevention the project checks do not hold fails", () => {
  const log = queue([cause("C-1", "FRD", "CHECK-4", "2026-11-21")], []);
  expect(fails(rework(log, { "docs/CHECKS.md": checks("| CHECK-1 | x | `bun test` | `test/x.ts` |") }))).toContain("C-1: prevention CHECK-4 does not exist");
  expect(fails(rework(log))).toContain("C-1: prevention CHECK-4 does not exist"); // no checks file at all
});

// covers: metrics/FRD-01/EX-9
// covers: metrics/FRD-01/DT-3
test("EX-9, DT-3: a prevention with a command but no replay fails", () => {
  const log = queue([cause("C-1", "FRD", "CHECK-4", "2026-11-21")], []);
  expect(fails(rework(log, { "docs/CHECKS.md": checks(NO_REPLAY) }))).toContain("C-1: prevention CHECK-4 has no replay");
});

// covers: metrics/FRD-01/EX-10
// covers: metrics/FRD-01/DT-4
test("EX-10, DT-4: a finding dated after the prevention shipped says it did not hold", () => {
  const log = queue([cause("C-1", "FRD", "CHECK-4", "2026-11-21")], [finding("R-7", "C-1", "2026-11-22")]);
  expect(fails(rework(log, { "docs/CHECKS.md": checks(PROVEN) }))).toContain("C-1: CHECK-4 did not prevent R-7");
});

// covers: metrics/FRD-01/EX-11
test("EX-11: a finding dated the same day as the prevention counts as after", () => {
  const log = queue([cause("C-1", "FRD", "CHECK-4", "2026-11-21")], [finding("R-7", "C-1", "2026-11-21")]);
  expect(fails(rework(log, { "docs/CHECKS.md": checks(PROVEN) }))).toContain("C-1: CHECK-4 did not prevent R-7");
});

// covers: metrics/FRD-01/EX-12
// covers: metrics/FRD-01/DT-5
test("EX-12, DT-5: a finding dated before the prevention is closed and must leave the log", () => {
  const log = queue([cause("C-1", "FRD", "CHECK-4", "2026-11-21")], [finding("R-2", "C-1", "2026-11-20")]);
  const r = fails(rework(log, { "docs/CHECKS.md": checks(PROVEN) }));
  expect(r).toContain("R-2: closed by CHECK-4, remove it from the log");
  expect(r).not.toContain("did not prevent");
});

// covers: metrics/FRD-01/EX-16
// covers: metrics/FRD-01/DT-6
test("EX-16, DT-6: a proven prevention and no open finding of the cause passes", () => {
  const log = queue([cause("C-1", "FRD", "CHECK-4", "2026-11-21")], []);
  expect(reworkFails(rework(log, { "docs/CHECKS.md": checks(PROVEN) }))).toEqual([]);
});

const LOG_EX5 = queue([cause("C-1", "FRD")], [finding("R-1", "C-1"), finding("R-2", "C-1")]);
const PIN = (n: number) => ({ ".scriptorium/config.json": JSON.stringify({ format: n }) });

// covers: metrics/FRD-01/EX-15
test("EX-15: status under format 2 passes and prints the failure as a warning", () => {
  const r = cli(rework(LOG_EX5, PIN(2)), "status", ".");
  expect(r.code).toBe(0);
  expect(r.out).toContain("WARN (format 3): ");
  expect(r.out).toContain("C-1 (FRD) found 2 times with no prevention: R-1, R-2");
});

// covers: metrics/FRD-01/EX-18
test("EX-18: status under format 3 fails with the line", () => {
  const r = cli(rework(LOG_EX5, PIN(3)), "status", ".");
  expect(r.code).toBe(1);
  expect(r.out).toContain("C-1 (FRD) found 2 times with no prevention: R-1, R-2");
  expect(r.out).not.toContain("WARN (format 3): C-1");
});

// covers: metrics/FRD-01/EX-1
test("EX-1, QC-5: a finding row with 4 cells, or one with 6, fails naming the file and the row", () => {
  for (const row of ["| R-1 | 2026-11-20 | SPEC-01-1 | C-1 |", "| R-1 | 2026-11-20 | SPEC-01-1 | C-1 | what | extra |"]) {
    const r = fails(rework(queue([cause("C-1")], [row])));
    expect(r).toContain("docs/metrics/rework.md");
    expect(r).toContain("R-1");
  }
  expect(reworkFails(rework(queue([cause("C-1")], [finding("R-1", "C-1")])))).toEqual([]); // mutant: a whole row is fine
});

// covers: metrics/FRD-01/EX-1
test("EX-1, QC-5: a cause row with 5 cells, or one with 7, fails naming the file and the row", () => {
  for (const row of ["| C-1 | FRD | some cause | 0 | none |", "| C-1 | FRD | some cause | 0 | none | n/a | extra |"]) {
    const r = fails(rework(queue([row], [])));
    expect(r).toContain("docs/metrics/rework.md");
    expect(r).toContain("C-1");
  }
  expect(reworkFails(rework(queue([cause("C-1")], [])))).toEqual([]); // mutant: a whole row is fine
});

// covers: metrics/FRD-01/EX-9
test("EX-9: a CHECKS.md table with no Replay column says the prevention has no replay", () => {
  const log = queue([cause("C-1", "FRD", "CHECK-4", "2026-11-21")], []);
  const noColumn = "# Checks\n\n| ID | Prevents | Command |\n|---|---|---|\n| CHECK-4 | x | `bun test` |\n";
  expect(fails(rework(log, { "docs/CHECKS.md": noColumn }))).toContain("C-1: prevention CHECK-4 has no replay");
  expect(reworkFails(rework(log, { "docs/CHECKS.md": checks(PROVEN) }))).toEqual([]); // mutant: with the column and a replay it passes
});

// A git repository whose queue file has dated commits: each step is a date and the findings the queue holds then.
const row = (id: string, change: string, cs: string, text = "what happened") => "| " + id + " | 2026-11-16 | " + change + " | " + cs + " | " + text + " |";
function historyRepo(steps: [string, string[]][], causes = [cause("C-1"), cause("C-2"), cause("C-3")]) {
  const dir = mkdtempSync(join(tmpdir(), "scriptorium-rework-history-"));
  const g = (...a: string[]) => execFileSync("git", a, { cwd: dir, encoding: "utf8" });
  g("init", "-q");
  g("config", "user.email", "t@example.com");
  g("config", "user.name", "T");
  g("config", "commit.gpgsign", "false");
  mkdirSync(join(dir, "docs", "metrics"), { recursive: true });
  writeFileSync(join(dir, "docs", "PRODUCT.md"), "# P\n\nStatus: Draft\n");
  for (const [date, findings] of steps) {
    writeFileSync(join(dir, "docs", "metrics", "rework.md"), queue(causes, findings));
    g("add", "-A");
    execFileSync("git", ["commit", "-q", "-m", "queue " + date], { cwd: dir, env: { ...process.env, GIT_AUTHOR_DATE: date + "T12:00:00", GIT_COMMITTER_DATE: date + "T12:00:00" } });
  }
  return dir;
}
const historyOf = (dir: string, id?: string) => reworkHistory(dir).filter((f) => !id || f.id === id);
const histCli = (dir: string) => {
  const r = Bun.spawnSync([process.execPath, join(import.meta.dir, "..", "scripts", "cli.ts"), "rework", "history", dir], { cwd: tmpdir() });
  return { code: r.exitCode, out: r.stdout.toString() + r.stderr.toString() };
};
const histLines = (dir: string) =>
  histCli(dir)
    .out.split("\n")
    .map((l) => l.trim());

// covers: metrics/FRD-02/EX-1
test("EX-1: a finding is opened at the commit that adds its row and closed at the commit that removes it", () => {
  const dir = historyRepo([
    ["2026-11-17", [row("R-1", "SPEC-01-1", "C-1")]],
    ["2026-11-23", []],
  ]);
  const r = historyOf(dir, "R-1");
  expect(r).toHaveLength(1);
  expect(r[0]?.opened).toBe("2026-11-17");
  expect(r[0]?.closed).toBe("2026-11-23");
  expect(r[0]?.change).toBe("SPEC-01-1");
  expect(r[0]?.cause).toBe("C-1");
  const still = historyRepo([["2026-11-17", [row("R-1", "SPEC-01-1", "C-1")]]]); // mutant: never removed, never closed
  expect(historyOf(still, "R-1")[0]?.closed).toBeFalsy();
});

// covers: metrics/FRD-02/EX-2
test("EX-2: editing the Finding text of a row keeps one finding, opened at the first commit", () => {
  const dir = historyRepo([
    ["2026-11-17", [row("R-1", "SPEC-01-1", "C-1", "first words")]],
    ["2026-11-18", [row("R-1", "SPEC-01-1", "C-1", "other words")]],
    ["2026-11-19", [row("R-1", "SPEC-01-1", "C-1", "more other words")]],
  ]);
  const r = historyOf(dir, "R-1");
  expect(r).toHaveLength(1);
  expect(r[0]?.opened).toBe("2026-11-17");
  expect(r[0]?.closed).toBeFalsy();
});

// covers: metrics/FRD-02/EX-3
test("EX-3: an id added, removed and added again is two findings, one closed and one open", () => {
  const dir = historyRepo([
    ["2026-11-17", [row("R-2", "SPEC-01-1", "C-1")]],
    ["2026-11-18", []],
    ["2026-11-19", [row("R-2", "SPEC-01-1", "C-1")]],
  ]);
  const r = historyOf(dir, "R-2");
  expect(r).toHaveLength(2);
  const closed = r.filter((f) => f.closed);
  const open = r.filter((f) => !f.closed);
  expect(closed).toHaveLength(1);
  expect(open).toHaveLength(1);
  expect(closed[0]?.opened).toBe("2026-11-17");
  expect(closed[0]?.closed).toBe("2026-11-18");
  expect(open[0]?.opened).toBe("2026-11-19");
});

// covers: metrics/FRD-02/EX-4
test("EX-4: the history prints opened, closed and open counts per week, from its Monday", () => {
  const dir = historyRepo([
    ["2026-11-16", [row("R-1", "SPEC-01-1", "C-1")]],
    ["2026-11-18", [row("R-1", "SPEC-01-1", "C-1"), row("R-2", "SPEC-01-1", "C-1")]],
    ["2026-11-24", [row("R-2", "SPEC-01-1", "C-1")]],
  ]);
  const r = histCli(dir);
  expect(r.code).toBe(0);
  const lines = r.out.split("\n").map((l) => l.trim());
  expect(lines).toContain("2026-11-16: opened 2, closed 0, open 2");
  expect(lines).toContain("2026-11-23: opened 0, closed 1, open 1");
});

// covers: metrics/FRD-02/EX-5
test("EX-5: the history counts findings per change and per cause", () => {
  const dir = historyRepo([["2026-11-17", [row("R-1", "SPEC-01-1", "C-1"), row("R-2", "SPEC-01-1", "C-1"), row("R-3", "SPEC-01-2", "C-3")]]]);
  const lines = histLines(dir);
  for (const l of ["SPEC-01-1: 2", "SPEC-01-2: 1", "C-1: 2", "C-3: 1"]) expect(lines).toContain(l);
  expect(lines).not.toContain("C-2: 1"); // a cause with no finding is not listed
});

// covers: metrics/FRD-02/EX-6
test("EX-6: a project with no rework queue prints no rework queue and exits 0", () => {
  const dir = mkdtempSync(join(tmpdir(), "scriptorium-norework-"));
  mkdirSync(join(dir, "docs"));
  writeFileSync(join(dir, "docs", "PRODUCT.md"), "# P\n\nStatus: Draft\n");
  const r = histCli(dir);
  expect(r.code).toBe(0);
  expect(r.out.trim()).toBe("no rework queue");
});

// covers: metrics/FRD-05/EX-8
test("EX-8: a judgment prevention with a reason passes and status prints the open-by-judgment line", () => {
  const reason = "the lead's own text has no source a tool can read";
  const log = queue(
    [cause("C-6", "Lead", "judgment: " + reason)],
    ["R-18", "R-42", "R-67", "R-79", "R-97"].map((id) => finding(id, "C-6")),
  );
  const root = rework(log);
  expect(fails(root)).toBe("");
  expect(reworkNotes(root)).toEqual(["C-6 open by judgment (5 findings): " + reason]);
  const r = cli(root, "status", ".");
  expect(r.code).toBe(0);
  expect(r.out).toContain("C-6 open by judgment (5 findings): " + reason);
});

// covers: metrics/FRD-05/EX-9
test("EX-9: a bare judgment: with five open findings fails as repeated with no prevention", () => {
  const log = queue(
    [cause("C-6", "Lead", "judgment:")],
    ["R-18", "R-42", "R-67", "R-79", "R-97"].map((id) => finding(id, "C-6")),
  );
  expect(fails(rework(log))).toContain("C-6 (Lead) found 5 times with no prevention: R-18, R-42, R-67, R-79, R-97");
});

// covers: metrics/FRD-05/EX-10
test("EX-10: none with the same five findings fails with the same line", () => {
  const log = queue(
    [cause("C-6", "Lead", "none")],
    ["R-18", "R-42", "R-67", "R-79", "R-97"].map((id) => finding(id, "C-6")),
  );
  expect(fails(rework(log))).toContain("C-6 (Lead) found 5 times with no prevention: R-18, R-42, R-67, R-79, R-97");
});

// covers: metrics/FRD-05/EX-11
test("EX-11: a judgment prevention with one open finding passes and prints it as open by judgment", () => {
  const reason = "no tool reads the reviewer's tone";
  const root = rework(queue([cause("C-6", "Lead", "judgment: " + reason)], [finding("R-18", "C-6")]));
  expect(fails(root)).toBe("");
  expect(reworkNotes(root)).toEqual(["C-6 open by judgment (1 findings): " + reason]);
});

// covers: metrics/FRD-05/EX-12
test("EX-12: findings before and after a judgment prevention are neither un-prevented nor closed", () => {
  const log = queue([cause("C-6", "Lead", "judgment: no tool reads the lead's own text", "2026-11-20")], [finding("R-18", "C-6", "2026-11-10"), finding("R-42", "C-6", "2026-11-30")]);
  const root = rework(log);
  const r = fails(root);
  expect(r).not.toContain("did not prevent");
  expect(r).not.toContain("remove it from the log");
  const notes = reworkNotes(root);
  expect(notes).toHaveLength(1);
  expect(notes[0]!.startsWith("C-6 open by judgment (2 findings): ")).toBe(true);
});

// covers: metrics/FRD-05/EX-15
test("EX-15: a format 3 project whose repeated causes are all judgment passes status", () => {
  const log = queue([cause("C-1", "FRD", "judgment: no tool reads the FRD's wording"), cause("C-2", "TP", "judgment: no tool reads the design trade-off"), cause("C-3")], [finding("R-1", "C-1"), finding("R-2", "C-1"), finding("R-3", "C-2"), finding("R-4", "C-2"), finding("R-5", "C-3")]);
  const root = rework(log, PIN(3));
  expect(fails(root)).toBe("");
  const r = cli(root, "status", ".");
  expect(r.code).toBe(0);
});

// covers: metrics/FRD-05/DT-1
test("DT-1: none, an empty cell and a bare judgment: pass with 0 or 1 open finding", () => {
  for (const p of ["none", "", "judgment:"]) {
    expect(reworkFails(rework(queue([cause("C-6", "Lead", p)], [])))).toEqual([]);
    expect(reworkFails(rework(queue([cause("C-6", "Lead", p)], [finding("R-18", "C-6")])))).toEqual([]);
  }
});

// covers: metrics/FRD-05/DT-2
test("DT-2: none, an empty cell and a bare judgment: fail with 2 open findings", () => {
  for (const p of ["none", "", "judgment:"]) {
    const r = fails(rework(queue([cause("C-6", "Lead", p)], [finding("R-18", "C-6"), finding("R-42", "C-6")])));
    expect(r).toContain("C-6 (Lead) found 2 times with no prevention: R-18, R-42");
  }
});

// covers: metrics/FRD-05/DT-3
test("DT-3: a judgment prevention with a reason passes with 0 and 3 open findings, printed as open by judgment", () => {
  const reason = "no tool reads the lead's own text";
  const zero = rework(queue([cause("C-6", "Lead", "judgment: " + reason)], []));
  expect(reworkFails(zero)).toEqual([]);
  expect(reworkNotes(zero)).toEqual(["C-6 open by judgment (0 findings): " + reason]);
  const three = rework(
    queue(
      [cause("C-6", "Lead", "judgment: " + reason)],
      ["R-18", "R-42", "R-67"].map((id) => finding(id, "C-6")),
    ),
  );
  expect(reworkFails(three)).toEqual([]);
  expect(reworkNotes(three)).toEqual(["C-6 open by judgment (3 findings): " + reason]);
});

// SPEC-05-2: a checks table with a Kind column.
const checksKind = (...rows: string[]) => "# Checks\n\n| ID | Prevents | Kind | Command | Replay |\n|---|---|---|---|---|\n" + rows.join("\n") + "\n";
const kindRow = (kind: string, replay = "`test/x.ts`") => "| CHECK-4 | x | " + kind + " | `bun test` | " + replay + " |";

// covers: metrics/FRD-05/EX-2
test("EX-2: a gate prevention with a command, a replay and no open finding passes", () => {
  const root = rework(queue([cause("C-3", "FRD", "CHECK-4", "2026-11-21")], []), { "docs/CHECKS.md": checksKind(kindRow("gate")) });
  expect(reworkFails(root)).toEqual([]);
  const r = cli(root, "status", ".");
  expect(r.code).toBe(0);
});

// covers: metrics/FRD-05/EX-3
test("EX-3: a checks table with no Kind column passes, reading the row as a command", () => {
  const root = rework(queue([cause("C-3", "FRD", "CHECK-4", "2026-11-21")], []), { "docs/CHECKS.md": checks(PROVEN) });
  expect(reworkFails(root)).toEqual([]);
});

// covers: metrics/FRD-05/EX-4
test("EX-4: a prevention of kind review fails, and kinds read case-insensitively", () => {
  const review = rework(queue([cause("C-3", "FRD", "CHECK-4", "2026-11-21")], []), { "docs/CHECKS.md": checksKind(kindRow("review")) });
  expect(fails(review)).toContain("C-3: prevention CHECK-4 has kind review, not command, gate, hook or ratchet");
  const capital = rework(queue([cause("C-3", "FRD", "CHECK-4", "2026-11-21")], []), { "docs/CHECKS.md": checksKind(kindRow("Gate")) });
  expect(reworkFails(capital)).toEqual([]);
});

// covers: metrics/FRD-05/EX-7
test("EX-7: a hook prevention with a command but no replay fails", () => {
  const root = rework(queue([cause("C-3", "FRD", "CHECK-4", "2026-11-21")], []), { "docs/CHECKS.md": checksKind(kindRow("hook", "")) });
  expect(fails(root)).toContain("C-3: prevention CHECK-4 has no replay");
});

// covers: metrics/FRD-05/DT-5
test("DT-5: a proven prevention of any kind follows FRD-01 DT-4 to DT-6", () => {
  const log = (findings: string[]) => queue([cause("C-3", "FRD", "CHECK-4", "2026-11-21")], findings);
  // A failure line may carry a leading format tag, so match the whole line minus that tag.
  const says = (out: string, line: string) => out.split("\n").some((l) => l.trim().endsWith(line));
  for (const k of ["command", "gate", "hook", ""]) {
    const name = k === "" ? "(empty kind)" : k;
    const table: Record<string, string> = { "docs/CHECKS.md": checksKind(kindRow(k)) };
    const after = fails(rework(log([finding("R-7", "C-3", "2026-11-22")]), table));
    expect([name, says(after, "C-3: CHECK-4 did not prevent R-7")]).toEqual([name, true]);
    const before = fails(rework(log([finding("R-2", "C-3", "2026-11-20")]), table));
    expect([name, says(before, "R-2: closed by CHECK-4, remove it from the log")]).toEqual([name, true]);
    expect([name, reworkFails(rework(log([]), table))]).toEqual([name, []]);
  }
});

// covers: metrics/FRD-05/EX-16
// property: metrics/FRD-05/EX-16
test("EX-16: a ratchet with open findings passes and prints them as open by ratchet", () => {
  const log = queue([cause("C-15", "FRD", "CHECK-3", "2026-11-21")], [finding("R-1", "C-15", "2026-11-20"), finding("R-2", "C-15", "2026-11-22")]);
  const root = rework(log, { "docs/CHECKS.md": checksBase(ratchet()), [BASE]: "584\n" });
  expect(reworkFails(root)).toEqual([]);
  expect(reworkNotes(root)).toEqual(["C-15 ratchet (2 findings): CHECK-3"]);
  const r = cli(root, "status", ".");
  expect(r.code).toBe(0);
  expect(r.out).toContain("C-15 ratchet (2 findings): CHECK-3");
});

// covers: metrics/FRD-05/EX-17
test("EX-17: a ratchet whose Baseline is missing still fails with open findings", () => {
  const log = queue([cause("C-15", "FRD", "CHECK-3", "2026-11-21")], [finding("R-1", "C-15", "2026-11-20"), finding("R-2", "C-15", "2026-11-22")]);
  expect(fails(rework(log, { "docs/CHECKS.md": checksBase(ratchet()) }))).toContain("C-15: ratchet CHECK-3: docs/metrics/paths-baseline.txt does not exist");
});

// covers: metrics/FRD-05/DT-6
test("DT-6: a proven ratchet passes findings dated before and after it, and prints them as open by ratchet", () => {
  const log = queue([cause("C-15", "FRD", "CHECK-3", "2026-11-21")], [finding("R-1", "C-15", "2026-11-20"), finding("R-2", "C-15", "2026-11-22")]);
  const root = rework(log, { "docs/CHECKS.md": checksBase(ratchet()), [BASE]: "584\n" });
  expect(reworkFails(root)).toEqual([]);
  expect(reworkNotes(root)).toEqual(["C-15 ratchet (2 findings): CHECK-3"]);
});

// SPEC-05-3: a checks table with Kind and Baseline columns.
const checksBase = (...rows: string[]) => "# Checks\n\n| ID | Prevents | Kind | Command | Replay | Baseline |\n|---|---|---|---|---|---|\n" + rows.join("\n") + "\n";
const ratchet = (baseline = "`docs/metrics/paths-baseline.txt`", kind = "ratchet") => "| CHECK-3 | x | " + kind + " | `bun test` | `test/x.ts` | " + baseline + " |";
const C15 = queue([cause("C-15", "FRD", "CHECK-3", "2026-11-21")], []);
const BASE = "docs/metrics/paths-baseline.txt";

// covers: metrics/FRD-05/EX-1
test("EX-1: a ratchet whose Baseline file holds one whole number passes status", () => {
  const root = rework(C15, { "docs/CHECKS.md": checksBase(ratchet()), [BASE]: "584\n" });
  expect(reworkFails(root)).toEqual([]);
  const r = cli(root, "status", ".");
  expect(r.code).toBe(0);
});

// covers: metrics/FRD-05/EX-5
test("EX-5: a ratchet whose Baseline file does not exist fails naming the path", () => {
  const root = rework(C15, { "docs/CHECKS.md": checksBase(ratchet()) });
  expect(fails(root)).toContain("C-15: ratchet CHECK-3: docs/metrics/paths-baseline.txt does not exist");
});

// covers: metrics/FRD-05/EX-6
test("EX-6: a ratchet whose Baseline file is not one whole number fails", () => {
  const read = (text: string) => fails(rework(C15, { "docs/CHECKS.md": checksBase(ratchet()), [BASE]: text }));
  const notOneNumber = "C-15: ratchet CHECK-3: docs/metrics/paths-baseline.txt does not hold one whole number";
  expect(read("about 584\n")).toContain(notOneNumber);
  expect(read("584 600\n")).toContain(notOneNumber);
  for (const ok of ["584", "  584  \n"]) {
    expect([ok, reworkFails(rework(C15, { "docs/CHECKS.md": checksBase(ratchet()), [BASE]: ok }))]).toEqual([ok, []]);
  }
});

// covers: metrics/FRD-05/EX-14
test("EX-14: under format 2 a missing Baseline prints as a warning and status passes", () => {
  const r = cli(rework(C15, { "docs/CHECKS.md": checksBase(ratchet()), ...PIN(2) }), "status", ".");
  expect(r.code).toBe(0);
  expect(r.out).toContain("WARN (format 3): ");
  expect(r.out).toContain("C-15: ratchet CHECK-3: docs/metrics/paths-baseline.txt does not exist");
});

// covers: metrics/FRD-05/DT-4
test("DT-4: a ratchet with no readable Baseline is an unproven prevention", () => {
  const unreadable = (cell: string, file?: string) => fails(rework(C15, { "docs/CHECKS.md": checksBase(ratchet(cell)), ...(file === undefined ? {} : { [BASE]: file }) }));
  expect(unreadable("")).toContain("C-15: ratchet CHECK-3: (no Baseline) does not exist");
  expect(unreadable("`" + BASE + "`")).toContain("C-15: ratchet CHECK-3: docs/metrics/paths-baseline.txt does not exist");
  expect(unreadable("`" + BASE + "`", "about 584\n")).toContain("C-15: ratchet CHECK-3: docs/metrics/paths-baseline.txt does not hold one whole number");
  // the Baseline cell is read only for a ratchet
  expect(reworkFails(rework(C15, { "docs/CHECKS.md": checksBase(ratchet("", "command")) }))).toEqual([]);
});

// SPEC-05-3 review gaps: a Baseline that is a directory, a ratchet with no Baseline column, and numbers that are not whole.
// covers: metrics/FRD-05/DT-4
// covers: metrics/FRD-05/EX-5
test("DT-4, EX-5: a ratchet whose Baseline names a directory fails as does not exist, and status does not crash", () => {
  const root = rework(C15, { "docs/CHECKS.md": checksBase(ratchet("`docs/metrics/base`")), "docs/metrics/base/keep.txt": "x\n" });
  expect(fails(root)).toContain("C-15: ratchet CHECK-3: docs/metrics/base does not exist");
  const r = cli(root, "status", ".");
  expect(r.out).toContain("C-15: ratchet CHECK-3: docs/metrics/base does not exist");
  expect(r.out).not.toContain("EISDIR");
});

// covers: metrics/FRD-05/DT-4
test("DT-4: a ratchet row in a checks table with no Baseline column fails as (no Baseline) does not exist", () => {
  const root = rework(C15, { "docs/CHECKS.md": checksKind(kindRow("ratchet").replace("CHECK-4", "CHECK-3")) });
  expect(fails(root)).toContain("C-15: ratchet CHECK-3: (no Baseline) does not exist");
});

// covers: metrics/FRD-05/EX-6
test("EX-6: a Baseline holding -1 or 5.5 does not hold one whole number", () => {
  for (const text of ["-1\n", "5.5\n"]) {
    const out = fails(rework(C15, { "docs/CHECKS.md": checksBase(ratchet()), [BASE]: text }));
    expect([text, out.includes("C-15: ratchet CHECK-3: docs/metrics/paths-baseline.txt does not hold one whole number")]).toEqual([text, true]);
  }
});
