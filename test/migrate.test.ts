import { test, expect } from "bun:test";
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { failsAt, migrate } from "../scripts/migrate.ts";

const SUM = "## Summary\n\ns\n\nLast change: 2026-11-20, written\n";
const ROWS = "| EX-1 | a | b |\n| EX-2 | c | d |\n";
// A format 2 spec but for its Rests on line, which migrate adds under Status; it quotes the TP beside it.
const SPEC = "# Spec\n\nStatus: Draft\n\n" + SUM + "\n## Rows\n" + ROWS + "\n## Files\n| File | Change |\n|---|---|\n| a.ts | new |\n\n## Tests first\nEX-1, EX-2\n\n## Build\nb\n\n## Done when\n`bun test`\n\n## Out of scope\nn\n\n## Open questions\nNone\n";
const OLD =
  "# Spec\n\nStatus: Draft\n\n" + SUM + "\n## Context\nc\n## Files\nf\n## Interfaces\ni\n## Data\nd\n## Tasks\n### Task 1: a\n- **Tests first:** EX-1\n- **Done when:** ok\n### Task 2: b\n- **Tests first:** EX-2\n- **Done when:** ok\n### Task 3: c\n- **Tests first:** EX-1\n- **Done when:** ok\n## Out of scope\nn\n";
const S1 = "docs/inbox/specs/SPEC-01-1-a.md";

function project(files: Record<string, string> = {}, config?: string) {
  const root = mkdtempSync(join(tmpdir(), "scriptorium-migrate-"));
  const all = { "docs/PRODUCT.md": "Status: Approved (2026-11-17)\n", "docs/inbox/PRD.md": "Status: Draft\n", "docs/inbox/tp/TP-01-a.md": "Status: Draft\n" + ROWS, [S1]: SPEC, ...files, ...(config ? { ".scriptorium/config.json": config } : {}) };
  for (const [p, t] of Object.entries(all)) {
    mkdirSync(join(root, p, ".."), { recursive: true });
    writeFileSync(join(root, p), t);
  }
  return root;
}
const read = (root: string, p: string) => readFileSync(join(root, p), "utf8");
const status = (root: string) => Bun.spawnSync([process.execPath, join(import.meta.dir, "..", "scripts", "check.ts"), "status", "."], { cwd: root }).exitCode;

// covers: chain/FRD-03/EX-10
test("a dry run lists the rewrite and changes no file", () => {
  const root = project();
  const r = migrate(root);
  expect(r.lines).toContain("  add Rests on: ../tp/TP-01-a.md to SPEC-01-1-a.md");
  expect(read(root, S1)).toBe(SPEC);
  expect(() => read(root, ".scriptorium/config.json")).toThrow();
});

// covers: chain/FRD-03/EX-11
// covers: chain/FRD-03/ST-1
test("apply writes the line under Status, moves the pin to 2 and status passes", () => {
  const root = project();
  const r = migrate(root, true);
  expect(r.code).toBe(0);
  expect(read(root, S1)).toBe(SPEC.replace("Status: Draft\n", "Status: Draft\nRests on: ../tp/TP-01-a.md\n"));
  expect(JSON.parse(read(root, ".scriptorium/config.json"))).toEqual({ format: 2 });
  expect(status(root)).toBe(0);
});

// covers: chain/FRD-03/EX-12
// covers: chain/FRD-03/ST-3
test("a spec to split keeps the pin, the mechanical rewrite stays", () => {
  const root = project({ "docs/inbox/specs/SPEC-02-1-b.md": OLD });
  const r = migrate(root, true);
  expect(r.code).toBe(1);
  expect(read(root, S1)).toContain("Rests on: ../tp/TP-01-a.md");
  expect(() => read(root, ".scriptorium/config.json")).toThrow(); // pin stays 1
  expect(r.lines).toContain("split docs/inbox/specs/SPEC-02-1-b.md with the migrate skill");
  expect(r.lines.join("\n")).not.toContain("SPEC-01-1-a.md with the migrate skill");
});

// covers: chain/FRD-03/EX-13
// covers: chain/FRD-03/ST-2
test("at the newest format there is nothing to migrate and nothing changes", () => {
  const root = project({}, '{"format": 5}');
  for (const apply of [false, true]) expect(migrate(root, apply)).toEqual({ lines: ["nothing to migrate: format 5 is the newest"], code: 0 });
  expect(read(root, S1)).toBe(SPEC);
  expect(read(root, ".scriptorium/config.json")).toBe('{"format": 5}');
});

test("the CLI runs migrate with and without --apply", () => {
  const root = project();
  const cli = (...a: string[]) => Bun.spawnSync([process.execPath, join(import.meta.dir, "..", "scripts", "check.ts"), "migrate", ...a], { cwd: root });
  expect(cli().stdout.toString()).toContain("add Rests on: ../tp/TP-01-a.md");
  expect(cli("--apply").exitCode).toBe(0);
  expect(read(root, ".scriptorium/config.json")).toContain('"format": 2');
});

// covers: chain/FRD-03/EX-21
test("EX-21: the dry run lists a Version line, which only format 2 fails", () => {
  const root = project({ "docs/inbox/PRD.md": "Status: Draft\n\n## A\nVersion: 1.2\n" });
  const r = migrate(root);
  expect(r.lines.join("\n")).toContain("version number in a document");
  expect(migrate(project()).lines.join("\n")).not.toContain("version number in a document"); // mutant: no Version line
});

// covers: chain/FRD-03/EX-22
test("EX-22: a CRLF spec gets its Rests on line ending in CRLF", () => {
  const crlf = SPEC.replace(/\n/g, "\r\n");
  const root = project({ [S1]: crlf });
  migrate(root, true);
  expect(read(root, S1)).toBe(crlf.replace("Status: Draft\r\n", "Status: Draft\r\nRests on: ../tp/TP-01-a.md\r\n"));
});

// covers: chain/FRD-03/EX-21
test("EX-21: the dry run lists an example no test tags, and not one that has a tag", () => {
  const frd = "# FRD-01: x\n\nStatus: Approved (2026-11-20)\n\n| Example | Rule |\n|---|---|\n| EX-1 | a |\n| EX-2 | b |\n";
  const spec = "Status: Approved (2026-11-20)\nRests on: ../frd/FRD-01-a.md\n\n## Rows\n\n| EX-1 | a |\n| EX-2 | b |\n\n## Files\n"; // D-37: a row fails once a spec that quotes it is started
  const files = { "docs/inbox/frd/FRD-01-a.md": frd, "docs/inbox/specs/SPEC-01-1-a.md": spec };
  const bare = migrate(project({ ...files, "test/a.test.ts": "// " + "cov" + "ers: inbox/FRD-01/EX-2\n" }));
  expect(bare.lines.join("\n")).toContain("FRD-01/EX-1");
  const tagged = migrate(project({ ...files, "test/a.test.ts": "// " + "cov" + "ers: inbox/FRD-01/EX-1\n// " + "cov" + "ers: inbox/FRD-01/EX-2\n" })); // mutant: both tags are there
  expect(tagged.lines.join("\n")).not.toContain("FRD-01/EX-1");
});

// covers: chain/FRD-14/EX-14
test("EX-14: the coverage scan under format 6 reads the nested test folders, so a dead tag there fails", () => {
  const root = mkdtempSync(join(tmpdir(), "scriptorium-migrate14-"));
  const files: Record<string, string> = {
    "docs/PRODUCT.md": "Status: Approved (2026-11-17)\n",
    "docs/chain/frd/FRD-01-a.md": "# FRD-01: x\n\nStatus: Approved (2026-12-04)\n\n" + SUM + "\n| Example | Rule |\n|---|---|\n| EX-1 | a |\n",
    "apps/x/test/a.test.ts": "// cov" + "ers: FRD-01/EX-1\n// cov" + "ers: FRD-01/EX-99\n", // EX-99 is defined by no FRD
    ".scriptorium/config.json": '{"format":5}',
  };
  for (const [p, t] of Object.entries(files)) {
    mkdirSync(join(root, p, ".."), { recursive: true });
    writeFileSync(join(root, p), t);
  }
  expect(failsAt(root, 6).fails.join("\n")).toContain("dead tag FRD-01/EX-99");
  expect(failsAt(root, 5).fails.join("\n")).not.toContain("dead tag FRD-01/EX-99"); // below 6 it is a warning, not a failure
});

// REQ-54 follow-up: the dry run lists the rework queue failures of the next format.
test("the dry run counts the rework queue failures of the next format", () => {
  const queue =
    "# Rework queue\n\nStatus: Draft\n\n## Causes\n\n| ID | Step | Cause | Open | Prevention | Since |\n|---|---|---|---|---|---|\n| C-1 | FRD | c | 2 | none | n/a |\n\n## Open findings\n\n| ID | Date | Change | Cause | Finding |\n|---|---|---|---|---|\n| R-1 | 2026-11-20 | SPEC-01-1 | C-1 | f |\n| R-2 | 2026-11-20 | SPEC-01-1 | C-1 | f |\n";
  const root = project({ "docs/metrics/rework.md": queue });
  expect(failsAt(root, 3).fails.some((f) => f.includes("C-1 (FRD) found 2 times with no prevention"))).toBe(true);
});
