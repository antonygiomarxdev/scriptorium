import { test, expect, spyOn } from "bun:test";
import * as check from "../scripts/check.ts";
import * as driftMod from "../scripts/drift.ts";
import * as testfilesMod from "../scripts/testfiles.ts";
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { approve } from "../scripts/drift.ts";
import { gateFile, chainState } from "../scripts/gate.ts";

const SUM = "## Summary\n\ns\n\nLast change: 2026-11-20, written\n";
const PRD = "# PRD\n\nStatus: Draft\n\n" + SUM;
const FRD = "# FRD\n\nStatus: Draft\nRests on: ../PRD.md\n\n" + SUM;
const spec = (files: string, status = "Draft") =>
  "# Spec\n\nStatus: " + status + "\nRests on: ../frd/FRD-01-a.md\n\n" + SUM + "\n## Rows\n| EX-1 | a | b |\n\n## Files\n| Path | Create or change | Holds |\n|---|---|---|\n" + files + "\n\n## Tests first\nEX-1\n\n## Build\nb\n\n## Done when\n`bun test`\n\n## Out of scope\nn\n\n## Open questions\nNone\n";
const row = (p: string) => "| `" + p + "` | Create | x |";
const req = (status: string, path: string) => "# REQ-1: x\n\nStatus: " + status + "\n\n" + SUM + "\nShort path: " + path + "\n";
const SPEC = "docs/chain/specs/SPEC-01-1-a.md";

function project(files: Record<string, string>, approveSpec = false) {
  const root = mkdtempSync(join(tmpdir(), "scriptorium-gate-"));
  const all: Record<string, string> = { "docs/PRODUCT.md": "# P\n\nStatus: Draft\n\n" + SUM, "docs/chain/PRD.md": PRD, "docs/chain/frd/FRD-01-a.md": FRD, ...files };
  for (const [p, t] of Object.entries(all)) {
    mkdirSync(join(root, p, ".."), { recursive: true });
    writeFileSync(join(root, p), t);
  }
  if (approveSpec) {
    approve(join(root, "docs/PRODUCT.md"), root, "2026-11-21");
    approve(join(root, "docs/chain/PRD.md"), root, "2026-11-21");
    approve(join(root, "docs/chain/frd/FRD-01-a.md"), root, "2026-11-21");
    approve(join(root, SPEC), root, "2026-11-21");
  }
  return root;
}

// covers: chain/FRD-04/EX-2
// covers: chain/FRD-04/DT-2
test("no spec lists the file: refused with the reason and how to write a spec", () => {
  const root = project({ [SPEC]: spec(row("scripts/a.ts")) }, true);
  const r = gateFile(root, "scripts/b.ts");
  expect(r).toContain("scripts/b.ts: no approved spec names it in its Files table");
  expect(r).toContain("spec");
});

// covers: chain/FRD-04/EX-3
test("only a draft spec lists the file: refused and the spec named as not approved", () => {
  const root = project({ [SPEC]: spec(row("scripts/a.ts")) });
  const r = gateFile(root, "scripts/a.ts");
  expect(r).toBeDefined();
  expect(r).toContain("SPEC-01-1-a.md");
  expect(r).toContain("not approved");
});

// covers: chain/FRD-04/EX-4
// covers: chain/FRD-04/DT-1
test("tests and docs go ahead with no spec", () => {
  const root = project({});
  expect(gateFile(root, "test/a.test.ts")).toBeUndefined();
  expect(gateFile(root, "docs/x.md")).toBeUndefined();
});

// covers: chain/FRD-04/EX-5
test("an accepted request with the short path lets the edit go ahead", () => {
  const root = project({ "docs/requests/REQ-1-a.md": req("Accepted", "scripts/c.ts") });
  expect(gateFile(root, "scripts/c.ts")).toBeUndefined();
});

// covers: chain/FRD-04/EX-6
test("an open request with the short path does not let the edit go ahead", () => {
  const root = project({ "docs/requests/REQ-1-a.md": req("Open", "scripts/c.ts") });
  expect(gateFile(root, "scripts/c.ts")).toBeDefined();
});

// covers: chain/FRD-04/EX-7
test("configuration is gated like code", () => {
  const root = project({ [SPEC]: spec(row("scripts/a.ts")) }, true);
  expect(gateFile(root, "package.json")).toContain("package.json: no approved spec names it in its Files table");
});

// covers: chain/FRD-04/EX-8
test("a Files row ending in a slash names the folder", () => {
  const root = project({ [SPEC]: spec(row("src/pickups/")) }, true);
  expect(gateFile(root, "src/pickups/book.ts")).toBeUndefined();
  expect(gateFile(root, "src/other/book.ts")).toBeDefined();
});

// covers: chain/FRD-04/DT-4
test("not exempt, named by an approved spec: allowed", () => {
  const root = project({ [SPEC]: spec(row("scripts/a.ts")) }, true);
  expect(gateFile(root, "scripts/a.ts")).toBeUndefined();
});

const frdRows = (ids: string[]) => FRD + "\n## Rows\n" + ids.map((i) => "| " + i + " | RULE-1 | positive | g | w | t |").join("\n") + "\n";
const specRows = (ids: string[], rests = "../frd/FRD-01-a.md") =>
  spec(row("scripts/a.ts"))
    .replace("../frd/FRD-01-a.md", rests)
    .replace("| EX-1 | a | b |", ids.map((i) => "| " + i + " | RULE-1 | positive | g | w | t |").join("\n"));
// Fixture tags are built so this file's own source holds no literal tag for the repository scan.
const tagOf = (slice: string, frd: string, id: string) => "// cov" + "ers: " + slice + "/" + frd + "/" + id + '\ntest("t", () => {});\n';
const tag = (id: string) => "// covers: chain/FRD-01/" + id + '\ntest("t", () => {});\n';

// covers: chain/FRD-04/EX-1
test("every quoted FRD row has a covers tag: the edit goes ahead", () => {
  const root = project({ "docs/chain/frd/FRD-01-a.md": frdRows(["EX-4"]), [SPEC]: specRows(["EX-4"]), "test/a.test.ts": tag("EX-4") }, true);
  expect(gateFile(root, "scripts/a.ts")).toBeUndefined();
});

// covers: chain/FRD-04/EX-10
// covers: chain/FRD-04/DT-3
test("a quoted FRD row without a covers tag: refused, write the tests first", () => {
  const root = project({ "docs/chain/frd/FRD-01-a.md": frdRows(["EX-4"]), [SPEC]: specRows(["EX-4"]), "test/a.test.ts": tag("EX-9") }, true);
  expect(gateFile(root, "scripts/a.ts")).toContain("write the tests first: FRD-01/EX-4");
});

// covers: chain/FRD-04/EX-11
test("rows quoted from a request need no covers tag", () => {
  const root = project({ "docs/requests/REQ-1-a.md": req("Accepted", "scripts/z.ts"), [SPEC]: specRows(["EX-4"], "../../requests/REQ-1-a.md") }, true);
  expect(gateFile(root, "scripts/a.ts")).toBeUndefined();
});

// covers: chain/FRD-04/EX-14
test("a spec changed after its approval does not unlock its files", () => {
  const files = { "docs/chain/frd/FRD-01-a.md": frdRows(["EX-4"]), [SPEC]: specRows(["EX-4"]), "test/a.test.ts": tag("EX-4") };
  const root = project(files, true);
  expect(gateFile(root, "scripts/a.ts")).toBeUndefined(); // mutant: untouched, it unlocks
  writeFileSync(join(root, SPEC), readFileSync(join(root, SPEC), "utf8").replace("\nb\n", "\nb, changed after approval\n"));
  expect(gateFile(root, "scripts/a.ts")).toBeDefined();
});

// covers: chain/FRD-04/EX-15
test("a covers tag for another FRD does not count", () => {
  const other = tagOf("chain", "FRD-02", "EX-4");
  const root = project({ "docs/chain/frd/FRD-01-a.md": frdRows(["EX-4"]), [SPEC]: specRows(["EX-4"]), "test/a.test.ts": other }, true);
  expect(gateFile(root, "scripts/a.ts")).toContain("write the tests first: FRD-01/EX-4");
});

// covers: chain/FRD-04/EX-15
test("a covers tag for the same FRD number in another slice does not count", () => {
  const twoSlices = { "docs/chain/frd/FRD-01-a.md": frdRows(["EX-4"]), "docs/other/PRD.md": PRD, "docs/other/frd/FRD-01-b.md": frdRows(["EX-4"]), [SPEC]: specRows(["EX-4"]) };
  const wrong = project({ ...twoSlices, "test/a.test.ts": tagOf("other", "FRD-01", "EX-4") }, true);
  expect(gateFile(wrong, "scripts/a.ts")).toContain("write the tests first");
  const right = project({ ...twoSlices, "test/a.test.ts": tagOf("chain", "FRD-01", "EX-4") }, true); // mutant: the tag of its own slice counts
  expect(gateFile(right, "scripts/a.ts")).toBeUndefined();
});

// covers: chain/FRD-08/EX-35
test("EX-35: a file named FRD-1-x.md is not an FRD to the gate: its rows ask for no tests", () => {
  const build = (frdName: string) => {
    const frd = "# FRD\n\nStatus: Draft\nRests on: ../PRD.md\n\n" + SUM + "\n## Rows\n| EX-1 | a | b |\n";
    const sp = spec(row("scripts/a.ts")).replace("../frd/FRD-01-a.md", "../frd/" + frdName);
    const root = project({ "docs/chain/frd/FRD-01-a.md": FRD, ["docs/chain/frd/" + frdName]: frd, [SPEC]: sp });
    for (const p of ["docs/PRODUCT.md", "docs/chain/PRD.md", "docs/chain/frd/" + frdName, SPEC]) approve(join(root, p), root, "2026-11-21");
    return root;
  };
  expect(gateFile(build("FRD-1-x.md"), "scripts/a.ts")).toBeUndefined(); // one digit: not an FRD, no tests asked for
  const real = gateFile(build("FRD-02-x.md"), "scripts/a.ts"); // mutant: two digits is an FRD, so its rows need tests
  expect(real).toContain("write the tests first");
});

// REQ-45: the gate computes the chain once per run.
const FILES = ["scripts/a.ts", "scripts/b.ts", "scripts/c.ts", "docs/chain/PRD.md"];

// covers: ops/REQ-45/LD-1
test("LD-1: a state built once gives every file the verdict a call without a state gives, and the state is the one used", () => {
  const root = project({ [SPEC]: spec(row("scripts/a.ts")) }, true);
  const state = chainState(root);
  const before = FILES.map((f) => gateFile(root, f));
  expect(before.some((v) => v === undefined)).toBe(true);
  expect(before.some((v) => v !== undefined)).toBe(true);
  expect(FILES.map((f) => gateFile(root, f, state))).toEqual(before);
  // The state is the one used: marking the spec drifted in it turns the allow into a refusal; a call without a state still allows.
  const spc = state.docs.find((d) => d.path.endsWith("SPEC-01-1-a.md"))!;
  state.drifted.add(spc.path.replaceAll("\\", "/"));
  expect(gateFile(root, "scripts/a.ts", state)).toBeDefined();
  expect(gateFile(root, "scripts/a.ts")).toBeUndefined();
});

// covers: ops/REQ-45/LD-2
test("LD-2: chainStatus and driftReport are called as often for 20 files as for 1", () => {
  const root = project({ [SPEC]: spec(row("scripts/a.ts")) }, true);
  const cs = spyOn(check, "chainStatus"),
    dr = spyOn(driftMod, "driftReport");
  try {
    const calls = (n: number) => {
      cs.mockClear(), dr.mockClear();
      const state = chainState(root);
      for (let i = 0; i < n; i++) gateFile(root, "scripts/f" + i + ".ts", state);
      return [cs.mock.calls.length, dr.mock.calls.length];
    };
    const one = calls(1);
    expect(one[0]).toBeGreaterThan(0); // the spy sees the calls at all
    expect(one[1]).toBeGreaterThan(0);
    expect(calls(20)).toEqual(one);
  } finally {
    cs.mockRestore(), dr.mockRestore();
  }
});

// SPEC-14-2 (REQ-47): the gate finds the tag in any test file of the project, at every format.
const appSpec = () => specRows(["EX-4"]).replace("scripts/a.ts", "apps/x/src/a.ts");
const appFiles = (extra: Record<string, string>) => ({ "docs/chain/frd/FRD-01-a.md": frdRows(["EX-4"]), [SPEC]: appSpec(), ...extra });
const pinFormat = (root: string, n: number) => {
  mkdirSync(join(root, ".scriptorium"), { recursive: true });
  writeFileSync(join(root, ".scriptorium", "config.json"), '{"format":' + n + "}");
};

// covers: chain/FRD-14/EX-5
test("EX-5: a tag in apps/x/test unlocks apps/x/src/a.ts", () => {
  const root = project(appFiles({ "apps/x/test/a.test.ts": tag("EX-4") }), true);
  expect(gateFile(root, "apps/x/src/a.ts")).toBeUndefined();
});

// covers: chain/FRD-14/EX-6
test("EX-6: with no tag anywhere the edit is refused with write the tests first", () => {
  const root = project(appFiles({}), true);
  expect(gateFile(root, "apps/x/src/a.ts")).toContain("write the tests first: FRD-01/EX-4");
});

// covers: chain/FRD-14/EX-7
test("EX-7: the same at format 5 goes ahead too", () => {
  const root = project(appFiles({ "apps/x/test/a.test.ts": tag("EX-4") }), true);
  pinFormat(root, 5);
  expect(gateFile(root, "apps/x/src/a.ts")).toBeUndefined();
});

// covers: chain/FRD-14/EX-5
test("EX-5: one state for a run lists the test files once, however many files and rows are checked", () => {
  const rows = ["EX-4", "EX-5"];
  const files = row("scripts/a.ts") + "\n" + row("scripts/b.ts");
  const root = project({ "docs/chain/frd/FRD-01-a.md": frdRows(rows), [SPEC]: specRows(rows).replace(row("scripts/a.ts"), files), "test/a.test.ts": tag("EX-4") + tag("EX-5") }, true);
  const spy = spyOn(testfilesMod, "testFiles");
  try {
    const state = chainState(root);
    expect(gateFile(root, "scripts/a.ts", state)).toBeUndefined(); // both rows are tagged, so the edits go ahead
    expect(gateFile(root, "scripts/b.ts", state)).toBeUndefined();
    expect(spy.mock.calls.length).toBe(1);
  } finally {
    spy.mockRestore();
  }
});
