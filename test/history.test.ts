import { test, expect } from "bun:test";
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, renameSync } from "node:fs";
import { execFileSync, spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { approve, fingerprint } from "../scripts/drift.ts";
import { history } from "../scripts/history.ts";

const body = (extra: string) => "# PRD\n\n## Requirements\n- **R-CHAIN-1.** The system shall work.\n- **R-CHAIN-2.** The system shall stay.\n" + extra;

function repo() {
  const dir = mkdtempSync(join(tmpdir(), "history-"));
  const g = (...a: string[]) => execFileSync("git", a, { cwd: dir, encoding: "utf8" });
  g("init", "-q");
  g("config", "user.email", "t@example.com");
  g("config", "user.name", "T");
  g("config", "commit.gpgsign", "false");
  const commit = (date: string, msg: string) => {
    g("add", "-A");
    execFileSync("git", ["commit", "-q", "-m", msg], { cwd: dir, env: { ...process.env, GIT_AUTHOR_DATE: date + "T12:00:00", GIT_COMMITTER_DATE: date + "T12:00:00" } });
  };
  return { dir, doc: join(dir, "PRD.md"), g, commit };
}
const approvedText = (b: string) => "Status: Approved (2026-11-20)\nApproval: content " + fingerprint(b) + "\n" + b;

// covers: chain/FRD-01/EX-18
test("FRD-01/EX-18: one line per commit, newest first, with date, short id and subject; no file changes", () => {
  const r = repo();
  writeFileSync(r.doc, "Status: Draft\n" + body(""));
  r.commit("2026-11-18", "docs: draft");
  writeFileSync(r.doc, "Status: Draft\n" + body("Note.\n"));
  r.commit("2026-11-20", "docs: approve");
  const before = readFileSync(r.doc, "utf8");
  const out = history(r.doc);
  expect(out).toHaveLength(2);
  expect(out[0]).toMatch(/^2026-11-20 [0-9a-f]{7,} docs: approve$/);
  expect(out[1]).toMatch(/^2026-11-18 [0-9a-f]{7,} docs: draft$/);
  expect(readFileSync(r.doc, "utf8")).toBe(before);
  expect(r.g("status", "--short")).toBe("");
});

// covers: chain/FRD-01/EX-19
test("FRD-01/EX-19: a document never committed prints no history and exits 0", () => {
  const r = repo();
  writeFileSync(r.doc, "Status: Draft\n" + body(""));
  expect(history(r.doc)).toEqual(["no history: not committed yet"]);
  const p = spawnSync("bun", [join(import.meta.dir, "../scripts/history.ts"), r.doc], { encoding: "utf8" });
  expect(p.status).toBe(0);
  expect(p.stdout.trim()).toBe("no history: not committed yet");
});

// covers: chain/FRD-01/EX-18
test("FRD-01/EX-18: the approval commit is found and ids changed since are grouped by id", () => {
  const r = repo();
  const v1 = body("");
  writeFileSync(r.doc, "Status: Draft\n" + v1);
  r.commit("2026-11-18", "docs: draft");
  writeFileSync(r.doc, approvedText(v1));
  r.commit("2026-11-20", "docs: approve");
  const v2 = v1.replace("shall work", "should work").replace("stay.\n", "stay.\n- **R-CHAIN-3.** New.\n");
  writeFileSync(r.doc, approvedText(v1).replace(v1, v2));
  r.commit("2026-11-22", "docs: edit");
  const out = history(r.doc);
  expect(out.filter((l) => /^\d{4}/.test(l))).toHaveLength(3);
  expect(out.join("\n")).toMatch(/approved at [0-9a-f]+ \(2026-11-20\)/);
  expect(out.slice(out.indexOf("changed since approval:") + 1)).toEqual(["  R-CHAIN-1: changed", "  R-CHAIN-3: added"]);
});

// covers: chain/FRD-01/EX-18
test("FRD-01/EX-18: a removed id is reported; an unchanged body reports no id", () => {
  const r = repo();
  const v1 = body("");
  writeFileSync(r.doc, approvedText(v1));
  r.commit("2026-11-20", "docs: approve");
  expect(history(r.doc).at(-1)).toBe("no id changed since approval");
  writeFileSync(r.doc, approvedText(v1).replace(v1, v1.replace("- **R-CHAIN-2.** The system shall stay.\n", "")));
  expect(history(r.doc).at(-1)).toBe("  R-CHAIN-2: removed");
});

// covers: chain/FRD-01/EX-18
test("FRD-01/EX-18: history follows a rename", () => {
  const r = repo();
  writeFileSync(r.doc, "Status: Draft\n" + body(""));
  r.commit("2026-11-18", "docs: draft");
  renameSync(r.doc, join(r.dir, "PRD2.md"));
  r.commit("2026-11-19", "docs: rename");
  expect(history(join(r.dir, "PRD2.md"))).toHaveLength(2);
});

// covers: chain/FRD-01/EX-18
test("FRD-01/EX-18: an Approval line that matches no commit is reported, the log still prints", () => {
  const r = repo();
  writeFileSync(r.doc, "Status: Approved (2026-11-20)\nApproval: content AAAAAAAAAAAA\n" + body(""));
  r.commit("2026-11-20", "docs: approve");
  const out = history(r.doc);
  expect(out[0]).toMatch(/docs: approve$/);
  expect(out[1]).toContain("approval commit not found");
});

test("usage: no argument or a missing file exits 2", () => {
  const s = join(import.meta.dir, "../scripts/history.ts");
  expect(spawnSync("bun", [s], { encoding: "utf8" }).status).toBe(2);
  expect(spawnSync("bun", [s, "nope.md"], { encoding: "utf8" }).status).toBe(2);
});

// covers: chain/FRD-08/EX-10
test("FRD-08/EX-10: a document approved with a fingerprint of the earlier form is found with its approval commit", () => {
  const r = repo();
  const v1 = body("");
  const EARLIER = "FN7UdKhCMyCq"; // the fingerprint of v1 before the formatting rule, frozen from the earlier fingerprint()
  const approvedEarlier = (b: string) => "Status: Approved (2026-11-20)\nApproval: content " + EARLIER + "\n" + b;
  writeFileSync(r.doc, "Status: Draft\n" + v1);
  r.commit("2026-11-18", "docs: draft");
  writeFileSync(r.doc, approvedEarlier(v1));
  r.commit("2026-11-20", "docs: approve");
  writeFileSync(r.doc, approvedEarlier(v1.replace("shall work", "should work")));
  r.commit("2026-11-22", "docs: edit");
  const out = history(r.doc);
  expect(out.join("\n")).toMatch(/approved at [0-9a-f]+ \(2026-11-20\)/);
  expect(out.join("\n")).not.toContain("approval commit not found");
  expect(out.slice(out.indexOf("changed since approval:") + 1)).toEqual(["  R-CHAIN-1: changed"]);
});

// SPEC-13-4 (REQ-44): `drift.ts changes <spec>` prints each changed row of a suspect spec with its old and new text. The chain is a git repository in a temporary folder.
const SUM = "## Summary\n\ns\n\nLast change: 2026-12-04, written\n";
const EX1 = "| EX-1 | RULE-1 | positive | g | w | t |";
const RULE1 = "| RULE-1 | A rule that holds. | FR-CHAIN-01-1 |";
const FRD =
  "# FRD-01: x\n\nStatus: Draft\nRests on: ../PRD.md\n\n" +
  SUM +
  "\n## Behavior\n\n| ID | Kind | Requirement |\n|---|---|---|\n| FR-CHAIN-01-1 | WHEN | the system shall x |\n" +
  "\n## Rules and examples\n\n| ID | Rule | Covers |\n|---|---|---|\n" +
  RULE1 +
  "\n" +
  "\n| Example | Rule | Kind | Given | When | Then |\n|---|---|---|---|---|---|\n" +
  EX1 +
  "\n";
const SPEC =
  "# SPEC-01-1: x\n\nStatus: Draft\nRests on: ../frd/FRD-01-a.md\n\n" + SUM + "\n## Rows\n\n" + EX1 + "\n\n## Files\n| Path | Create or change | Holds |\n|---|---|---|\n| `scripts/a.ts` | Create | x |\n\n## Tests first\nEX-1\n\n## Build\nb\n\n## Done when\n`bun test`\n\n## Out of scope\nn\n\n## Open questions\nNone\n";

// An approved chain, committed once (when `commitApproved`), then a row of the FRD changed and committed.
function chain(change: [string, string], commitApproved: boolean, ex1 = EX1) {
  const r = repo();
  const files: Record<string, string> = { "docs/PRODUCT.md": "# P\n\nStatus: Draft\n\n" + SUM, "docs/chain/PRD.md": "# PRD\n\nStatus: Draft\n\n" + SUM, "docs/chain/frd/FRD-01-a.md": FRD.replace(EX1, ex1), "docs/chain/specs/SPEC-01-1-a.md": SPEC.replace(EX1, ex1) };
  for (const [p, t] of Object.entries(files)) {
    mkdirSync(join(r.dir, p, ".."), { recursive: true });
    writeFileSync(join(r.dir, p), t);
  }
  const frd = join(r.dir, "docs/chain/frd/FRD-01-a.md"),
    spec = join(r.dir, "docs/chain/specs/SPEC-01-1-a.md");
  for (const d of ["docs/PRODUCT.md", "docs/chain/PRD.md", "docs/chain/frd/FRD-01-a.md", "docs/chain/specs/SPEC-01-1-a.md"]) approve(join(r.dir, d), r.dir, "2026-12-04");
  if (commitApproved) r.commit("2026-12-04", "docs: approve the chain");
  writeFileSync(frd, readFileSync(frd, "utf8").replace(change[0], change[1]));
  r.commit("2026-12-05", "docs: change a row");
  return { ...r, spec };
}
function changes(r: { dir: string; spec: string }) {
  const p = spawnSync("bun", [join(import.meta.dir, "../scripts/drift.ts"), "changes", r.spec, r.dir], { encoding: "utf8", cwd: r.dir });
  return { code: p.status, out: (p.stdout + p.stderr).replaceAll("\\", "/") };
}

// covers: chain/FRD-13/EX-11
test("EX-11: a quoted row that changed prints its id, the old text from the spec's quote and the new text from the FRD, and exits 0", () => {
  const out = changes(chain([EX1, "| EX-1 | RULE-1 | positive | g | w | changed |"], false));
  expect(out.code).toBe(0);
  expect(out.out).toContain("EX-1");
  expect(out.out).toContain("old: " + EX1);
  expect(out.out).toContain("new: | EX-1 | RULE-1 | positive | g | w | changed |");
});

// covers: chain/FRD-13/EX-12
test("EX-12: a named row the spec does not quote prints the old text from the commit that holds the recorded hash", () => {
  const out = changes(chain([RULE1, "| RULE-1 | A rule that no longer holds. | FR-CHAIN-01-1 |"], true));
  expect(out.code).toBe(0);
  expect(out.out).toContain("RULE-1");
  expect(out.out).toContain("old: " + RULE1);
  expect(out.out).toContain("new: | RULE-1 | A rule that no longer holds. | FR-CHAIN-01-1 |");
  expect(out.out).not.toContain("old text not found");
});

// covers: chain/FRD-13/EX-13
test("EX-13: when no commit holds the recorded row it prints old text not found and the new text, and exits 0", () => {
  const out = changes(chain([RULE1, "| RULE-1 | A rule that no longer holds. | FR-CHAIN-01-1 |"], false));
  expect(out.code).toBe(0);
  expect(out.out).toContain("RULE-1");
  expect(out.out).toContain("old text not found");
  expect(out.out).toContain("new: | RULE-1 | A rule that no longer holds. | FR-CHAIN-01-1 |");
});

// covers: chain/FRD-13/EX-11
test("EX-11: a quoted row the FRD no longer has prints new: missing", () => {
  const out = changes(chain([EX1 + "\n", ""], false));
  expect(out.code).toBe(0);
  expect(out.out).toContain("EX-1");
  expect(out.out).toContain("old: " + EX1);
  expect(out.out).toContain("new: missing");
});

// covers: chain/FRD-13/EX-11
test("EX-11: only the rows that changed are listed, not the other rows of the record", () => {
  const out = changes(chain([EX1, "| EX-1 | RULE-1 | positive | g | w | changed |"], false));
  expect(out.code).toBe(0);
  expect(out.out.trim().split("\n")).toEqual(["EX-1", "old: " + EX1, "new: | EX-1 | RULE-1 | positive | g | w | changed |"]); // RULE-1 and FR-CHAIN-01-1 are in the record and unchanged
});

// covers: chain/FRD-13/EX-11
test("EX-11: the printed old and new texts have their runs of spaces collapsed to one", () => {
  const padded = "|  EX-1   | RULE-1  |  positive | g | w | t |";
  const out = changes(chain([padded, "|  EX-1   | RULE-1  |  positive | g | w |   changed   |"], false, padded));
  expect(out.code).toBe(0);
  expect(out.out).toContain("old: " + EX1 + "\n");
  expect(out.out).toContain("new: | EX-1 | RULE-1 | positive | g | w | changed |\n");
});
