// The rework queue (FRD-01 of metrics): docs/metrics/rework.md holds the causes of rework and the open findings. Pure reads, no log.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { cells } from "./lint-docs.ts"; // the table reading the CHECKS rules of lint-docs use

export const QUEUE = "docs/metrics/rework.md";
const JUDGMENT = /^judgment:\s*(.*)$/i; // a prevention no tool can check: open by judgment, with its reason (SPEC-05-1)
export type Cause = { id: string; step: string; prevention: string; since: string };
export type Finding = { id: string; date: string; change: string; cause: string };
export type Queue = { causes: Cause[]; findings: Finding[]; unreadable: string[] };

// A pipe inside a cell is not supported: it splits the cell, and the row is then reported as unreadable.
// undefined when the project has no rework queue. Rows start with "| C-" (cause) or "| R-" (finding); a row with too few cells is unreadable.
export function readQueue(root: string): Queue | undefined {
  const p = join(root, QUEUE);
  return existsSync(p) ? parseQueue(readFileSync(p, "utf8")) : undefined;
}

// The queue in a text, which is how history reads each version of the file.
export function parseQueue(text: string): Queue {
  const q: Queue = { causes: [], findings: [], unreadable: [] };
  for (const line of text.split(/\r?\n/)) {
    const isCause = /^\|\s*C-\d+\s*\|/.test(line);
    if (!isCause && !/^\|\s*R-\d+\s*\|/.test(line)) continue;
    const c = cells(line);
    if (isCause && c.length === 6) q.causes.push({ id: c[0]!, step: c[1]!, prevention: c[4]!, since: c[5]! });
    else if (!isCause && c.length === 5) q.findings.push({ id: c[0]!, date: c[1]!, change: c[2]!, cause: c[3]! });
    else q.unreadable.push(QUEUE + ": cannot read the row " + c[0] + " (" + c.length + " cells)");
  }
  return q;
}

// The replay, kind and baseline of each CHECKS.md row by id, read through the header row like the CHECKS rules of lint-docs (which also fail a row with no command).
type CheckRow = { replay: string; kind: string; baseline: string }; // kind and baseline: SPEC-05-2, SPEC-05-3
function checkRows(root: string): Map<string, CheckRow> {
  const rows = new Map<string, CheckRow>();
  const p = join(root, "docs", "CHECKS.md");
  if (!existsSync(p)) return rows;
  let at = -1; // the Replay column of the header row; -1 when the table has none
  let kindAt = -1; // the Kind column of the header row; -1 when the table has none
  let baseAt = -1; // the Baseline column of the header row; -1 when the table has none
  let header = false;
  for (const line of readFileSync(p, "utf8").split(/\r?\n/)) {
    if (!/^\s*\|/.test(line)) {
      header = false;
      continue;
    }
    if (/^[\s:|-]+$/.test(line)) continue;
    const c = cells(line);
    if (!header) {
      header = true;
      at = c.indexOf("Replay");
      kindAt = c.indexOf("Kind");
      baseAt = c.indexOf("Baseline");
    } else
      rows.set(c[0]!, {
        replay: c[at] ?? "",
        kind: kindAt < 0 ? "command" : (c[kindAt] ?? "").trim().toLowerCase() || "command",
        baseline: baseAt < 0 ? "" : (c[baseAt] ?? "").replace(/`/g, "").trim(),
      });
  }
  return rows;
}

// RULE-1 to RULE-4: causes and findings agree, repeated causes get a prevention, a prevention is proven and holds. Tagged format 3.
export function reworkFails(root: string): string[] {
  const q = readQueue(root);
  if (!q) return [];
  const known = new Set(q.causes.map((c) => c.id));
  const fails = [...q.unreadable];
  for (const f of q.findings) {
    if (!f.cause) fails.push(f.id + ": no cause");
    else if (!known.has(f.cause)) fails.push(f.id + ": unknown cause " + f.cause);
  }
  const checks = checkRows(root);
  for (const c of q.causes) {
    const open = q.findings.filter((f) => f.cause === c.id);
    const j = JUDGMENT.exec(c.prevention);
    if (/^(none|)$/i.test(c.prevention) || (j && !j[1]!.trim())) {
      // DT-1, DT-2: a bare "judgment:" is no prevention
      if (open.length >= 2) fails.push(c.id + " (" + c.step + ") found " + open.length + " times with no prevention: " + open.map((f) => f.id).join(", "));
      continue;
    }
    if (j) continue; // judgment with a reason: open by judgment, no failure (SPEC-05-1)
    const check = checks.get(c.prevention);
    const wrong = check?.kind === "ratchet" ? baselineProblem(root, check.baseline) : ""; // read the Baseline once
    // DT-3: a prevention is proven when its row exists and has a replay
    if (check === undefined) fails.push(c.id + ": prevention " + c.prevention + " does not exist");
    else if (!["command", "gate", "hook", "ratchet"].includes(check.kind)) fails.push(c.id + ": prevention " + c.prevention + " has kind " + check.kind + ", not command, gate, hook or ratchet");
    else if (!check.replay.trim()) fails.push(c.id + ": prevention " + c.prevention + " has no replay");
    else if (wrong)
      fails.push(c.id + ": ratchet " + c.prevention + ": " + (check.baseline || "(no Baseline)") + " " + wrong); // SPEC-05-3
    else if (check.kind === "ratchet")
      continue; // DT-6: a ratchet keeps its cause's open findings in the log
    else {
      const after = open.filter((f) => f.date >= c.since); // the same day counts as after
      if (after.length)
        fails.push(...after.map((f) => c.id + ": " + c.prevention + " did not prevent " + f.id)); // DT-4
      else fails.push(...open.map((f) => f.id + ": closed by " + c.prevention + ", remove it from the log")); // DT-5
    }
  }
  return fails.map((f) => "[format 3] " + f);
}

export type Opened = { id: string; change: string; cause: string; opened: string; closed?: string };

// Every finding the queue file ever held, from git: opened at the commit that adds its row, closed at the commit that removes it.
// A row whose text only changes stays one finding; an id added again after its removal is a new finding.
export function reworkHistory(root: string): Opened[] {
  const git = (...a: string[]) => execFileSync("git", a, { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
  let log: string;
  try {
    log = git("log", "--reverse", "--format=%as %H", "--", QUEUE);
  } catch {
    return []; // not a repository, or no commit yet
  }
  const all: Opened[] = [];
  const open = new Map<string, Opened>();
  for (const line of log.split("\n").filter(Boolean)) {
    const [date, sha] = line.split(" ") as [string, string];
    let text = "";
    try {
      text = git("show", sha + ":" + QUEUE);
    } catch {} // the file is gone at this commit: every finding closes
    const now = new Map(parseQueue(text).findings.map((f) => [f.id, f]));
    for (const [id, o] of open)
      if (!now.has(id)) {
        o.closed = date;
        open.delete(id);
      }
    for (const [id, f] of now)
      if (!open.has(id)) {
        const o = { id, change: f.change, cause: f.cause, opened: date };
        open.set(id, o);
        all.push(o);
      }
  }
  return all;
}

// What is wrong with a ratchet's Baseline file, "" when it holds one whole number (SPEC-05-3).
// A path that is not a regular file, or that cannot be read, does not exist as a baseline.
function baselineProblem(root: string, p: string): string {
  const at = join(root, p);
  let text: string;
  try {
    if (!p || !statSync(at).isFile()) return "does not exist";
    text = readFileSync(at, "utf8");
  } catch {
    return "does not exist";
  }
  return /^\s*\d+\s*$/.test(text) ? "" : "does not hold one whole number";
}

// The causes open by judgment, one line each: "C-n open by judgment (N findings): <reason>", and a ratchet's open
// findings as "C-n ratchet (N findings): CHECK-x". Notes, not failures (SPEC-05-1, SPEC-05-4).
export function reworkNotes(root: string): string[] {
  const q = readQueue(root);
  if (!q) return [];
  const checks = checkRows(root);
  return q.causes.flatMap((c) => {
    const j = JUDGMENT.exec(c.prevention);
    const n = q.findings.filter((f) => f.cause === c.id).length;
    if (j && j[1]!.trim()) return [c.id + " open by judgment (" + n + " findings): " + j[1]!.trim()];
    const check = checks.get(c.prevention);
    return check?.kind === "ratchet" && check.replay.trim() && !baselineProblem(root, check.baseline) ? [c.id + " ratchet (" + n + " findings): " + c.prevention] : [];
  });
}
