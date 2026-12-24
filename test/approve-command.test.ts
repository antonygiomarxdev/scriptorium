import { test, expect } from "bun:test";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { reviewed } from "./reviewed.ts";
import * as rc from "../scripts/review-doc.ts";
import { approve, fingerprint } from "../scripts/drift.ts";
import { readRecord } from "../src/review/index.ts";

const S = join(import.meta.dir, "..", "scripts");
const OK = "Approved (2026-12-20)";
const T = (status: string) => "# T\n\nStatus: " + status + "\n\n## Summary\n\ns\n";
const PRD = "docs/a/PRD.md";
const TP = "docs/a/tp/TP-01-x.md";
const FRD = "docs/a/frd/FRD-01-x.md";
const SPEC = "docs/a/specs/SPEC-01-1-x.md";
const NO = "no review of this version: run review-doc";

function write(root: string, rel: string, text: string): void {
  const path = join(root, rel);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, text);
}

function read(root: string, rel: string): string {
  return readFileSync(join(root, rel), "utf8");
}

function folder(): string {
  return mkdtempSync(join(realpathSync.native(tmpdir()), "approve-command-"));
}

function makeProject(): string {
  const root = folder();
  write(root, ".scriptorium/config.json", '{"format":5,"reviewModel":"m"}');
  for (const rel of ["docs/PRODUCT.md", "docs/tp/TP.md", PRD, TP, FRD]) write(root, rel, T(OK));
  return root;
}

function run(cwd: string, script: string, ...args: string[]) {
  const r = Bun.spawnSync([process.execPath, join(S, script), ...args], { cwd });
  return { code: r.exitCode, out: r.stdout.toString(), err: r.stderr.toString() };
}

function refused(cwd: string, script: string, args: string[], file: string, line: string): void {
  const before = readFileSync(file, "utf8");
  const r = run(cwd, script, ...args);
  expect(r).toEqual({ code: 1, err: "", out: "FAIL " + line + "\n" });
  expect(readFileSync(file, "utf8")).toBe(before);
}

// covers: chain/FRD-18/EX-17
test("EX-17: approving a PRD edited after its review is refused by each command", () => {
  const root = makeProject();
  try {
    write(root, ".scriptorium/config.json", '{"format":1}');
    write(root, PRD, T("Draft") + "R-A-1 a.\n");
    reviewed(root, PRD);
    write(root, PRD, T("Draft") + "R-A-1 b.\n");
    for (const script of ["check.ts", "drift.ts", "cli.ts"]) {
      refused(root, script, ["approve", PRD], join(root, PRD), "docs/a/PRD.md: " + NO);
    }
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}, 120000);

// covers: chain/FRD-18/EX-17
test("EX-17: approve refuses paths outside docs and documents that are not chain documents", () => {
  const root = makeProject();
  try {
    write(root, "README.md", T("Draft"));
    write(root, "docs/a/s.md", T("Superseded by x.md (2026-12-20)"));
    write(root, "docs/adr/ADR-001-x.md", "# A\n\n## Status\n\nProposed\n\n## Summary\n\ns\n");
    write(root, "docs/requests/REQ-6-x.md", T("Draft"));
    refused(root, "check.ts", ["approve", "README.md"], join(root, "README.md"), "README.md: approve is for documents under docs/: move it there first");
    refused(root, "check.ts", ["approve", "docs/a/s.md"], join(root, "docs/a/s.md"), "docs/a/s.md: no Status line");
    refused(root, "check.ts", ["approve", "docs/adr/ADR-001-x.md"], join(root, "docs/adr/ADR-001-x.md"), "docs/adr/ADR-001-x.md: no Status line");
    refused(root, "check.ts", ["approve", "docs/requests/REQ-6-x.md"], join(root, "docs/requests/REQ-6-x.md"), "docs/requests/REQ-6-x.md: the owner accepts a request on its Status line; approve is for chain documents");
    const none = run(root, "check.ts", "approve", "docs/a/nope.md"); // a path that does not exist
    expect(none.code).toBe(1);
    expect(none.out).toStartWith("FAIL docs/a/nope.md: ");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}, 120000);

// covers: chain/FRD-18/EX-17
test("EX-17: approve names the document as it is inside its project and reads its format there", () => {
  const root = makeProject();
  const other = folder();
  try {
    write(root, PRD, T("Draft"));
    refused(other, "check.ts", ["approve", join(root, PRD)], join(root, PRD), "docs/a/PRD.md: " + NO);
    // only where the path opens in another case
    if (existsSync(join(root, "DOCS/A/prd.md"))) {
      for (const script of ["check.ts", "drift.ts", "cli.ts"]) {
        refused(root, script, ["approve", "DOCS/A/prd.md"], join(root, PRD), "docs/a/PRD.md: " + NO);
      }
      write(root, ".scriptorium/config.json", '{"format":9}');
      for (const script of ["check.ts", "drift.ts", "cli.ts"]) {
        expect(run(other, script, "approve", join(root, "DOCS/A/prd.md")).out).toContain("this project uses format 9");
      }
    }
  } finally {
    rmSync(root, { recursive: true, force: true });
    rmSync(other, { recursive: true, force: true });
  }
}, 120000);

// covers: chain/FRD-18/EX-3
test("EX-3: a review records the fingerprint of the text before the reader's edit, and approve refuses the edited file", async () => {
  const root = makeProject();
  try {
    const first = T("Draft") + "\n| EX-1 | a |\n";
    write(root, FRD, first);
    const reader = async (copy: string, model: string) => {
      write(root, FRD, T("Draft") + "\n| EX-1 | b |\n");
      return { text: "RESULT: OK" };
    };
    const r = await rc.reviewCommand(join(root, FRD), root, reader);
    expect(r.code).toBe(0);
    expect(readRecord(root, FRD)?.content).toBe(fingerprint(first));
    refused(root, "check.ts", ["approve", FRD], join(root, FRD), FRD + ": " + NO);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}, 120000);

// covers: chain/FRD-18/EX-3
test("EX-3: an edit by the done command makes approve refuse, and approve takes the checked text or none", () => {
  const root = makeProject();
  try {
    const first = "# S\n\nStatus: Draft\nRests on: ../tp/TP-01-x.md\n\n## Done when\n\n`bun edit.ts`\n";
    write(root, SPEC, first);
    write(root, "edit.ts", 'import { appendFileSync } from "node:fs";\nappendFileSync("docs/a/specs/SPEC-01-1-x.md", "More.\\n");\nprocess.exitCode = 1;\n');
    reviewed(root, SPEC);
    const r = run(root, "check.ts", "approve", SPEC);
    expect(r).toEqual({ code: 1, err: "", out: "FAIL " + SPEC + ": " + NO + "\n" });
    expect(read(root, SPEC)).toBe(first + "More.\n");
    const prd = join(root, PRD);
    expect(() => approve(prd, root, "2026-12-21", "other")).toThrow(NO);
    expect(read(root, PRD)).toBe(T(OK));
    approve(prd, root, "2026-12-21", read(root, PRD));
    expect(read(root, PRD).split("\n")[2]).toBe("Status: Approved (2026-12-21)");
    write(root, PRD, T(OK));
    approve(prd, root, "2026-12-21");
    expect(read(root, PRD).split("\n")[2]).toBe("Status: Approved (2026-12-21)");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}, 120000);

// covers: chain/FRD-18/EX-23
test("EX-23: the done command gets no ignored folder and the record holds its output, then approve approves", async () => {
  const root = makeProject();
  try {
    execFileSync("git", ["init"], { cwd: root, stdio: "ignore" });
    write(root, ".gitignore", "node_modules/\n");
    write(root, "node_modules/left/index.js", "export const left = 1;\n");
    write(root, "use.ts", 'import { left } from "left";\nconsole.log(left);\n');
    write(root, SPEC, "# S\n\nStatus: Draft\nRests on: ../tp/TP-01-x.md\n\n## Done when\n\n`bun use.ts && bun test ./test/new.test.ts`\n");
    let copied = true;
    let done = "";
    const reader = async (copy: string) => {
      copied = existsSync(join(copy, "node_modules"));
      done = readFileSync(join(copy, ".review-doc/done.txt"), "utf8");
      return { text: "RESULT: OK" };
    };
    const r = await rc.reviewCommand(join(root, SPEC), root, reader);
    expect(r.code).toBe(0);
    expect(copied).toBe(false);
    for (const text of [done, readRecord(root, SPEC)!.done]) {
      expect(text).toContain("new.test.ts");
      expect(text).not.toContain("left");
    }
    const a = run(root, "check.ts", "approve", SPEC, ".", "--date", "2026-12-24");
    expect(a.code).toBe(0);
    expect(a.out).toContain("PASS approve docs/a/specs/SPEC-01-1-x.md");
    expect(read(root, SPEC).split("\n")[2]).toBe("Status: Approved (2026-12-24)");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}, 120000);

// covers: chain/FRD-18/EX-29
test("EX-29: a spec at format 1 with a Done when line in each task runs no done command and approves", async () => {
  const root = makeProject();
  try {
    write(root, ".scriptorium/config.json", '{"format":1,"reviewModel":"m"}');
    const rel = "docs/a/specs/SPEC-01-x.md";
    write(root, rel, T("Draft") + "\n### Task 1: a\n\n- **Done when:** `bun ran.ts`\n\n### Task 2: b\n\n- **Done when:** `bun ran.ts`\n");
    write(root, "ran.ts", 'await Bun.write("ran.txt", "x");\n');
    const r = await rc.reviewCommand(join(root, rel), root, async () => ({ text: "RESULT: OK" }));
    expect(r.code).toBe(0);
    expect(readRecord(root, rel)).toBeDefined();
    expect(readRecord(root, rel)!.done).toBeUndefined();
    expect(run(root, "check.ts", "approve", rel).code).toBe(0);
    expect(existsSync(join(root, "ran.txt"))).toBe(false);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}, 120000);

// covers: chain/FRD-18/EX-17
test("EX-17: drift.ts approve passes every argument on, and the preload reaches the process it starts", () => {
  const root = makeProject();
  try {
    write(root, PRD, T("Draft"));
    reviewed(root, PRD);
    write(root, "pre.ts", 'import { appendFileSync } from "node:fs";\nappendFileSync("pre.txt", "x");\n');
    expect(run(root, "drift.ts", "approve", PRD, ".", "--date", "x").code).toBe(2);
    expect(run(root, "drift.ts", "approve").code).toBe(2);
    const r = Bun.spawnSync([process.execPath, "--preload", "./pre.ts", join(S, "drift.ts"), "approve", PRD, ".", "--date", "2026-12-19"], { cwd: root });
    expect(r.exitCode).toBe(0);
    expect(r.stdout.toString()).toContain("PASS approve docs/a/PRD.md");
    expect(read(root, PRD).split("\n")[2]).toBe("Status: Approved (2026-12-19)");
    expect(read(root, "pre.txt")).toBe("xx");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}, 120000);
