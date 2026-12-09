import { test, expect, spyOn } from "bun:test";
import * as fs from "node:fs";
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { specFails } from "../scripts/check.ts";
import { buildGraph, ready } from "../scripts/graph.ts";
import { approve } from "../scripts/drift.ts";

// Tags are built here so this file's own fixtures are not scanned as real tags.
const cov = (s: string) => "cov" + "ers: " + s;
const SUM = "## Summary\n\ns\n\nLast change: 2026-11-20, written\n";
const PRD = "# PRD\n\nStatus: Draft\n\n" + SUM;
const frd = (rows: string) => "# FRD\n\nStatus: Draft\nRests on: ../PRD.md\n\n" + SUM + "\n## Examples\n\n| Example | Rule |\n|---|---|\n" + rows + "\n";
const spec = (quoted: string, files: string) =>
  "# Spec\n\nStatus: Draft\nRests on: ../frd/FRD-01-a.md\n\n" + SUM + "\n## Rows\n\n" + quoted + "\n\n## Files\n| Path | Create or change | Holds |\n|---|---|---|\n" + files + "\n\n## Tests first\nEX-1\n\n## Build\nb\n\n## Done when\n`bun test`\n\n## Out of scope\nn\n\n## Open questions\nNone\n";
const FRD_ID = "docs/chain/frd/FRD-01-a.md",
  SPEC_ID = "docs/chain/specs/SPEC-01-1-a.md";

function project(frdRows: string, quoted: string) {
  const root = mkdtempSync(join(tmpdir(), "scriptorium-graph-"));
  const files: Record<string, string> = {
    "docs/PRODUCT.md": "# P\n\nStatus: Draft\n\n" + SUM,
    "docs/chain/PRD.md": PRD,
    [FRD_ID]: frd(frdRows),
    [SPEC_ID]: spec(quoted, "| `scripts/a.ts` | Create | x |"),
    "test/a.test.ts": "// " + cov("FRD-01/EX-1") + "\n",
  };
  for (const [p, t] of Object.entries(files)) {
    mkdirSync(join(root, p, ".."), { recursive: true });
    writeFileSync(join(root, p), t);
  }
  return { root, tests: [join(root, "test")] };
}
const has = (g: ReturnType<typeof buildGraph>, from: string, to: string, kind: string) => g.edges.some((e) => e.from === from && e.to === to && e.kind === kind);

// covers: chain/FRD-01/EX-42
test("EX-42: the graph holds the nodes of the FRD, the row, the spec, the test and the file, and the five edges between them", () => {
  const p = project("| EX-1 | a |", "| EX-1 | a |");
  const g = buildGraph(p.root, p.tests);
  const test = g.nodes.find((n) => n.kind === "test" && n.id.endsWith("test/a.test.ts"));
  expect(g.nodes.filter((n) => n.kind === "doc" && [FRD_ID, SPEC_ID].includes(n.id)).length).toBe(2);
  expect(g.nodes.some((n) => n.kind === "row" && n.id === FRD_ID + "#EX-1")).toBe(true);
  expect(test).toBeDefined();
  expect(g.nodes.some((n) => n.kind === "file" && n.id === "scripts/a.ts")).toBe(true);
  expect(has(g, SPEC_ID, FRD_ID, "restsOn")).toBe(true);
  expect(has(g, SPEC_ID, FRD_ID + "#EX-1", "quotes")).toBe(true);
  expect(has(g, test!.id, FRD_ID + "#EX-1", "covers")).toBe(true);
  expect(has(g, SPEC_ID, "scripts/a.ts", "names")).toBe(true);
});

// covers: chain/FRD-01/EX-42
test("EX-42: every node has a hash of its text, and editing a document changes only its hash", () => {
  const p = project("| EX-1 | a |", "| EX-1 | a |");
  const hashes = () =>
    Object.fromEntries(
      buildGraph(p.root, p.tests)
        .nodes.filter((n) => n.kind === "doc")
        .map((n) => [n.id, n.hash]),
    );
  const before = hashes();
  expect(Object.keys(before).length).toBeGreaterThanOrEqual(4);
  expect(Object.values(before).every((h) => typeof h === "string" && h.length > 0)).toBe(true);
  writeFileSync(join(p.root, SPEC_ID), readFileSync(join(p.root, SPEC_ID), "utf8").replace("## Open questions\nNone", "## Open questions\nNone yet"));
  const after = hashes();
  expect(after[SPEC_ID]).not.toBe(before[SPEC_ID]);
  expect(after[FRD_ID]).toBe(before[FRD_ID]);
});

// covers: chain/FRD-01/EX-44
test("EX-44: a quoted row the FRD no longer has makes no quotes edge, and status fails as before", () => {
  const p = project("| EX-1 | a |", "| EX-1 | a |\n| EX-9 | gone |");
  const g = buildGraph(p.root, p.tests);
  expect(has(g, SPEC_ID, FRD_ID + "#EX-1", "quotes")).toBe(true); // the row that exists still has its edge
  expect(g.edges.filter((e) => e.kind === "quotes" && e.to.endsWith("#EX-9"))).toEqual([]);
  const at = join(p.root, SPEC_ID);
  expect(specFails(readFileSync(at, "utf8"), at, 6).some((f) => f.includes("quoted row not found"))).toBe(true);
});

// SPEC-01-5: the plugin below counts the calls of chainStatus in a copy of check.ts held in memory, so no counter sits in production code.
// It is a preload of a subprocess because status is a CLI command that runs only as the entry file.
const COUNTER = String.raw`import { plugin } from "bun";
plugin({
  name: "count-chainStatus",
  setup(build) {
    build.onLoad({ filter: /scripts.check\.ts$/ }, async (args) => {
      const src = (await Bun.file(args.path).text()).replace(/^#![^\n]*\n/, "");
      const head = "export function chainStatus(root: string)";
      if (!src.includes(head)) throw new Error("chainStatus signature not found");
      const pre = "let __n = 0;\nprocess.on('exit', () => console.error('CHAINSTATUS_CALLS=' + __n));\n";
      return { contents: pre + src.replace(head, "function __chainStatus(root: string)") + "\nexport function chainStatus(root: string) { __n++; return __chainStatus(root); }\n", loader: "ts" };
    });
  },
});
`;

// covers: chain/FRD-01/EX-43
test("EX-43: one status run over a chain of several documents walks the chain once", async () => {
  const p = project("| EX-1 | a |", "| EX-1 | a |");
  const plug = join(mkdtempSync(join(tmpdir(), "scriptorium-count-")), "count.js");
  writeFileSync(plug, COUNTER);
  const proc = Bun.spawn(["bun", "--preload", plug, join(import.meta.dir, "..", "scripts", "check.ts"), "status", p.root], { stdout: "pipe", stderr: "pipe" });
  const [out, err, code] = await Promise.all([new Response(proc.stdout).text(), new Response(proc.stderr).text(), proc.exited]);
  expect(out).toContain("PASS status"); // the run is a real status run, with its verdict unchanged
  expect(code).toBe(0);
  expect(Number(/CHAINSTATUS_CALLS=(\d+)/.exec(err)?.[1])).toBe(1);
});

// covers: chain/FRD-01/EX-45
// Three functions keep their own read, by the specs: `walk` finds the test files, not the documents; `approve` and `clear` walk once per command (SPEC-01-5, out of scope).
const OWN = ["walk", "approve", "clear"];
test("EX-45: drift, trace and the gate list no folder of documents and call no chain walk of their own", () => {
  const offences: string[] = [];
  for (const f of ["drift", "trace", "gate"]) {
    let fn = "";
    readFileSync(join(import.meta.dir, "..", "scripts", f + ".ts"), "utf8")
      .split(/\r?\n/)
      .forEach((raw, i) => {
        const l = raw.replace(/\/\/.*$/, ""); // comments say what the code no longer does
        fn = /^(?:export )?function (\w+)/.exec(l)?.[1] ?? fn;
        if (OWN.includes(fn) || /^import /.test(l)) return;
        if (l.includes("readdirSync")) offences.push(f + ".ts:" + (i + 1) + " lists a folder: " + l.trim());
        // a default argument of a function is the one place a walk may stay: the caller can hand the graph's documents instead
        if (l.includes("chainStatus(") && !/\bfunction\b.*=\s*chainStatus\(/.test(l)) offences.push(f + ".ts:" + (i + 1) + " calls the chain walk: " + l.trim());
      });
  }
  expect(offences).toEqual([]);
});

// SPEC-01-7: the commands impact and orphans. The CLI is the interface, so each test runs it in a fresh project.
const adr = (status: string) => "# ADR-001: x\n\n## Status\n" + status + "\n\n" + SUM;
function proj(o: { rows?: string; quoted?: string; status?: string; extra?: string; more?: Record<string, string> } = {}) {
  const root = mkdtempSync(join(tmpdir(), "scriptorium-graph-"));
  const rows = o.rows ?? "| EX-1 | a |";
  const files: Record<string, string> = {
    "docs/PRODUCT.md": "# P\n\nStatus: Draft\n\n" + SUM,
    "docs/chain/PRD.md": PRD,
    [FRD_ID]: frd(rows).replace("Status: Draft", "Status: " + (o.status ?? "Draft")) + (o.extra ?? ""),
    [SPEC_ID]: spec(o.quoted ?? "| EX-1 | a |", "| `scripts/a.ts` | Create | x |"),
    "test/a.test.ts": "// " + cov("FRD-01/EX-1") + "\n",
    ...o.more,
  };
  for (const [p, t] of Object.entries(files)) {
    mkdirSync(join(root, p, ".."), { recursive: true });
    writeFileSync(join(root, p), t);
  }
  return root;
}
async function cli(root: string, ...args: string[]) {
  const p = Bun.spawn(["bun", join(import.meta.dir, "..", "scripts", "check.ts"), ...args], { cwd: root, stdout: "pipe", stderr: "pipe" });
  const [out, err, code] = await Promise.all([new Response(p.stdout).text(), new Response(p.stderr).text(), p.exited]);
  return { code, out: (out + err).replaceAll("\\", "/") };
}
const lineOf = (out: string, s: string) => out.split("\n").findIndex((l) => l.includes(s));

// covers: chain/FRD-01/EX-46
test("EX-46: the impact of a row lists the spec, then the test, then the file", async () => {
  const r = await cli(proj(), "impact", FRD_ID + "#EX-1");
  const [s, t, f] = [lineOf(r.out, "SPEC-01-1-a.md"), lineOf(r.out, "a.test.ts"), lineOf(r.out, "scripts/a.ts")];
  expect(r.code).toBe(0);
  expect(s).toBeGreaterThanOrEqual(0);
  expect(t).toBeGreaterThan(s);
  expect(f).toBeGreaterThan(t);
});

// covers: chain/FRD-01/EX-47
test("EX-47: a row nothing quotes or tags prints that nothing rests on it and exits 0", async () => {
  const r = await cli(proj({ rows: "| EX-1 | a |\n| EX-2 | b |" }), "impact", FRD_ID + "#EX-2");
  expect(r.code).toBe(0);
  expect(r.out).toContain("nothing rests on it");
});

// covers: chain/FRD-01/EX-48
test("EX-48: an id the FRD does not define fails and names it", async () => {
  const r = await cli(proj(), "impact", FRD_ID + "#EX-99");
  expect(r.code).toBe(1);
  expect(r.out).toContain("EX-99");
});

const APPROVED_FRD = "Approved (2026-12-04)";
const TWO = { rows: "| EX-1 | a |\n| EX-2 | b |", status: APPROVED_FRD };

// covers: chain/FRD-01/EX-49
test("EX-49: orphans lists the row no spec quotes, not the row one does, and exits 0", async () => {
  const r = await cli(proj(TWO), "orphans");
  expect(r.code).toBe(0);
  expect(r.out.split("\n").filter((l) => l.includes("EX-2")).length).toBe(1);
  expect(r.out).not.toContain("EX-1");
});

// covers: chain/FRD-01/EX-50
test("EX-50: a waived row is not listed", async () => {
  const r = await cli(proj({ ...TWO, extra: "\n- uncovered: EX-2 needs a real clock\n" }), "orphans");
  expect(r.code).toBe(0);
  expect(r.out).not.toContain("EX-2");
});

// covers: chain/FRD-01/EX-51
test("EX-51: an ADR no TP cites and an accepted request no PRD or FRD cites are listed; cited ones are not", async () => {
  const more = {
    "docs/adr/ADR-001-x.md": adr("Accepted"),
    "docs/adr/ADR-002-x.md": adr("Accepted").replace("ADR-001", "ADR-002"),
    "docs/requests/REQ-1-x.md": "# REQ-1: x\n\nStatus: Accepted\n\n" + SUM,
    "docs/requests/REQ-2-x.md": "# REQ-2: x\n\nStatus: Accepted\n\n" + SUM,
    "docs/chain/tp/TP-01-a.md": "# TP\n\nStatus: Draft\nRests on: ../frd/FRD-01-a.md\n\n" + SUM + "\nUses ADR-002.\n",
  };
  const r = await cli(proj({ more, extra: "\nSee REQ-2.\n" }), "orphans");
  expect(r.code).toBe(0);
  expect(r.out).toContain("ADR-001-x.md");
  expect(r.out).toContain("REQ-1-x.md");
  expect(r.out).not.toContain("ADR-002-x.md");
  expect(r.out).not.toContain("REQ-2-x.md");
});

// covers: chain/FRD-01/EX-60
test("EX-60: a code file that three specs name is read once when the graph is built", () => {
  const named = (n: number) => spec("| EX-1 | a |", "| `scripts/a.ts` | Create | x |").replace("SPEC-01-1", "SPEC-01-" + n);
  const root = proj({ more: { "scripts/a.ts": "export const a = 1;\n", "docs/chain/specs/SPEC-01-2-b.md": named(2), "docs/chain/specs/SPEC-01-3-c.md": named(3) } });
  const spy = spyOn(fs, "readFileSync");
  try {
    const g = buildGraph(root, [join(root, "test")]);
    expect(g.edges.filter((e) => e.kind === "names" && e.to === "scripts/a.ts").length).toBe(3); // three specs do name it
    expect(spy.mock.calls.filter((c) => String(c[0]).replaceAll("\\", "/").endsWith("scripts/a.ts")).length).toBe(1);
  } finally {
    spy.mockRestore();
  }
});

// SPEC-01-8: a cycle of parents. Format 6 is not released (NEWEST is 5), so the EX-52 run raises NEWEST to 6 in an in-memory copy of format.ts.
const NEWEST6 = String.raw`import { plugin } from "bun";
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
const TP = (rests: string) => "# TP\n\nStatus: Draft\nRests on: " + rests + "\n\n" + SUM;
const loop = () => proj({ more: { "docs/chain/tp/TP-01-a.md": TP("./TP-01-b.md"), "docs/chain/tp/TP-01-b.md": TP("./TP-01-a.md") } });
const pinned = (root: string, n: number) => {
  mkdirSync(join(root, ".scriptorium"), { recursive: true });
  writeFileSync(join(root, ".scriptorium", "config.json"), '{"format":' + n + "}");
  return root;
};
async function status(root: string, preload?: string) {
  const args = [preload ? "--preload" : "", preload ?? ""].filter(Boolean);
  const p = Bun.spawn(["bun", ...args, join(import.meta.dir, "..", "scripts", "check.ts"), "status"], { cwd: root, stdout: "pipe", stderr: "pipe" });
  const [out, err, code] = await Promise.all([new Response(p.stdout).text(), new Response(p.stderr).text(), p.exited]);
  return { code, out: (out + err).replaceAll("\\", "/") };
}
const six = () => {
  const f = join(mkdtempSync(join(tmpdir(), "scriptorium-six-")), "six.js");
  writeFileSync(f, NEWEST6);
  return f;
};

// covers: chain/FRD-01/EX-52
test("EX-52: two TPs resting on each other fail status, naming both; a chain with no cycle does not", async () => {
  const r = await status(pinned(loop(), 6), six());
  expect(r.code).toBe(1);
  const line = r.out.split("\n").find((l) => l.startsWith("FAIL") && l.includes("cycle"));
  expect(line).toBeDefined();
  expect(line).toContain("TP-01-a.md");
  expect(line).toContain("TP-01-b.md");
  const ok = await status(pinned(proj(), 6), six());
  expect(ok.code).toBe(0);
  expect(ok.out).not.toContain("cycle");
});

// covers: chain/FRD-01/EX-53
test("EX-53: under a pin before format 6 the cycle is a warning and status passes", async () => {
  const r = await status(pinned(loop(), 5));
  expect(r.code).toBe(0);
  const line = r.out.split("\n").find((l) => l.startsWith("WARN") && l.includes("(format 6)") && l.includes("cycle"));
  expect(line).toBeDefined();
  expect(line).toContain("TP-01-a.md");
  expect(line).toContain("TP-01-b.md");
  expect(r.out).not.toMatch(/^FAIL/m);
});

// SPEC-01-9: a changed quoted row names the tests and files that rested on it. The spec quotes EX-1 and EX-2; EX-1 changes in the FRD after everything is approved.
function changed(tagBoth: boolean) {
  const root = proj({
    rows: "| EX-1 | a |\n| EX-2 | b |",
    quoted: "| EX-1 | a |\n| EX-2 | b |",
    more: { "test/a.test.ts": "// " + cov("FRD-01/EX-1") + (tagBoth ? "\n// " + cov("FRD-01/EX-2") : "") + "\n" },
  });
  for (const d of ["docs/PRODUCT.md", "docs/chain/PRD.md", FRD_ID, SPEC_ID]) approve(join(root, d), root, "2026-12-04");
  writeFileSync(join(root, FRD_ID), readFileSync(join(root, FRD_ID), "utf8").replace("| EX-1 | a |", "| EX-1 | a, changed |"));
  return root;
}
const warnLine = (out: string) => out.split("\n").find((l) => l.startsWith("WARN") && l.includes("EX-1") && l.includes("changed"));

// covers: chain/FRD-01/EX-54
test("EX-54: a spec not built whose quoted row changed prints a warning naming the test file and the code file, besides the failures", async () => {
  const r = await status(changed(false));
  const w = warnLine(r.out);
  expect(w).toBeDefined();
  expect(w).toContain("SPEC-01-1-a.md");
  expect(w).toContain("a.test.ts");
  expect(w).toContain("scripts/a.ts");
  expect(r.code).toBe(1); // the failure fails status; the warning adds nothing to it
});

// covers: chain/FRD-01/EX-55
test("EX-55: the same spec built prints no such warning", async () => {
  const r = await status(changed(true));
  expect(r.code).toBe(1); // the chain is still drifted: only the warning is absent
  expect(warnLine(r.out)).toBeUndefined();
});

// covers: chain/FRD-01/EX-54
test("EX-54: of two quoted rows only the one that changed gets a warning", async () => {
  const r = await status(changed(false));
  expect(warnLine(r.out)).toBeDefined();
  expect(r.out.split("\n").filter((l) => l.startsWith("WARN") && l.includes("EX-2") && l.includes("changed"))).toEqual([]);
});

// SPEC-01-10: which specs are independent. Specs are approved and tagged as the row says; the command prints one line per group of the specs not built.
function indep(specs: Record<string, { quoted: string; files: string[] }>, tagged: string[]) {
  const more: Record<string, string> = { "test/a.test.ts": "// nothing\n" + tagged.map((t) => "// " + cov("FRD-01/" + t)).join("\n") + "\n" };
  for (const [name, s] of Object.entries(specs)) more["docs/chain/specs/" + name + "-x.md"] = spec(s.quoted, s.files.map((f) => "| `" + f + "` | Create | x |").join("\n"));
  const root = proj({ rows: "| EX-1 | a |\n| EX-2 | b |", more });
  const d = (p: string) => approve(join(root, p), root, "2026-12-04");
  ["docs/PRODUCT.md", "docs/chain/PRD.md", FRD_ID, SPEC_ID, ...Object.keys(more).filter((p) => p.includes("/specs/"))].forEach(d);
  return root;
}
const groups = (out: string) => out.split("\n").filter((l) => /^group \d+:/.test(l));
const ONE = { quoted: "| EX-1 | a |", files: [] as string[] };

// covers: chain/FRD-01/EX-56
test("EX-56: two specs not built that name different files are in groups of their own", async () => {
  const root = indep({ "SPEC-01-2": { ...ONE, files: ["scripts/a.ts"] }, "SPEC-01-3": { ...ONE, files: ["scripts/b.ts"] } }, []);
  const r = await cli(root, "independent");
  expect(r.code).toBe(0);
  const g = groups(r.out).filter((l) => l.includes("SPEC-01-2") || l.includes("SPEC-01-3"));
  expect(g.length).toBe(2);
  expect(g.every((l) => !(l.includes("SPEC-01-2") && l.includes("SPEC-01-3")))).toBe(true);
});

// covers: chain/FRD-01/EX-57
test("EX-57: two specs that also share a file are in one group", async () => {
  const files = ["scripts/c.ts"];
  const root = indep({ "SPEC-01-2": { ...ONE, files: ["scripts/a.ts", ...files] }, "SPEC-01-3": { ...ONE, files: ["scripts/b.ts", ...files] } }, []);
  const r = await cli(root, "independent");
  expect(r.code).toBe(0);
  expect(groups(r.out).filter((l) => l.includes("SPEC-01-2") && l.includes("SPEC-01-3")).length).toBe(1);
});

// covers: chain/FRD-01/EX-58
test("EX-58: a built spec is not listed, and the spec not built that shares its file is in a group of its own", async () => {
  const root = indep({ "SPEC-01-2": { quoted: "| EX-1 | a |", files: ["scripts/a.ts"] }, "SPEC-01-3": { quoted: "| EX-2 | b |", files: ["scripts/a.ts"] } }, ["EX-1"]);
  const r = await cli(root, "independent");
  expect(r.code).toBe(0);
  expect(r.out).not.toContain("SPEC-01-2");
  const g = groups(r.out).filter((l) => l.includes("SPEC-01-3"));
  expect(g.length).toBe(1);
  expect(g[0]).not.toContain("SPEC-01-1");
});

// SPEC-01-12: what orphans counts as cited, and what it leaves out.
const REQ = (n: number, status: string) => ({ ["docs/requests/REQ-" + n + "-x.md"]: "# REQ-" + n + ": x\n\nStatus: " + status + "\n\n" + SUM });
const listed = async (root: string) => {
  const r = await cli(root, "orphans");
  expect(r.code).toBe(0);
  return r.out;
};

// covers: chain/FRD-01/EX-61
test("EX-61: an accepted request that an approved spec rests on is not listed; one nothing cites still is", async () => {
  const more = { ...REQ(1, "Accepted"), ...REQ(2, "Accepted"), "docs/chain/specs/SPEC-01-2-x.md": spec("| EX-1 | a |", "| `scripts/b.ts` | Create | x |").replace("Rests on: ../frd/FRD-01-a.md", "Rests on: ../../requests/REQ-1-x.md") };
  const root = proj({ more });
  approve(join(root, "docs/chain/specs/SPEC-01-2-x.md"), root, "2026-12-04");
  const out = await listed(root);
  expect(out).not.toContain("REQ-1-x.md");
  expect(out).toContain("REQ-2-x.md");
});

// covers: chain/FRD-01/EX-62
test("EX-62: an accepted request that a row of the decision register names is not listed; one nothing cites still is", async () => {
  const more = { ...REQ(1, "Accepted"), ...REQ(2, "Accepted"), "docs/DECISIONS.md": "# Decisions\n\n| ID | Date | Decision | Goes into |\n|---|---|---|---|\n| D-1 | 2026-12-04 | Answers for REQ-1. | docs/PRODUCT.md |\n" };
  const out = await listed(proj({ more }));
  expect(out).not.toContain("REQ-1-x.md");
  expect(out).toContain("REQ-2-x.md");
});

// covers: chain/FRD-01/EX-63
test("EX-63: an unquoted row of a superseded FRD is not listed, while the same row of an approved FRD is", async () => {
  const two = { rows: "| EX-1 | a |\n| EX-2 | b |", quoted: "| EX-2 | b |" };
  expect(await listed(proj({ ...two, status: "Superseded by ../PRD.md (2026-12-04)" }))).not.toContain("EX-1");
  expect(await listed(proj({ ...two, status: "Approved (2026-12-04)" }))).toContain("EX-1");
});

// covers: chain/FRD-01/EX-64
test("EX-64: a request that is Open or Superseded and nothing cites is not listed, while an accepted one is", async () => {
  const more = { ...REQ(1, "Open"), ...REQ(2, "Accepted"), ...REQ(3, "Superseded by ./REQ-2-x.md (2026-12-04)") };
  const out = await listed(proj({ more }));
  expect(out).not.toContain("REQ-1-x.md");
  expect(out).not.toContain("REQ-3-x.md");
  expect(out).toContain("REQ-2-x.md");
});

// SPEC-15-4 (REQ-43): blocked-by edges and the ready query. Three approved specs of one folder, each quoting one row of the FRD:
// SPEC-01-1 quotes EX-1, SPEC-01-2 quotes EX-2 and is blocked by SPEC-01-1, SPEC-01-3 quotes EX-2 and has no blocker.
// A spec is built when its row is tagged; `tagged` lists the tagged rows.
const S1 = "docs/chain/specs/SPEC-01-1-a.md",
  S2 = "docs/chain/specs/SPEC-01-2-x.md",
  S3 = "docs/chain/specs/SPEC-01-3-x.md";
function blocked(tagged: string[], opts: { blocker?: string; three?: boolean } = {}) {
  const withLine = (t: string, line: string) => t.replace("Rests on: ../frd/FRD-01-a.md\n", "Rests on: ../frd/FRD-01-a.md\nBlocked by: " + line + "\n");
  const more: Record<string, string> = {
    "test/a.test.ts": "// nothing\n" + tagged.map((t) => "// " + cov("FRD-01/" + t)).join("\n") + "\n",
    [S2]: withLine(spec("| EX-2 | b |", "| `scripts/b.ts` | Create | x |"), opts.blocker ?? "SPEC-01-1"),
  };
  if (opts.three) more[S3] = withLine(spec("| EX-2 | b |", "| `scripts/c.ts` | Create | x |"), "none");
  const root = proj({ rows: "| EX-1 | a |\n| EX-2 | b |", more });
  const first = join(root, S1);
  writeFileSync(first, withLine(readFileSync(first, "utf8"), "none"));
  for (const p of ["docs/PRODUCT.md", "docs/chain/PRD.md", FRD_ID, S1, S2, ...(opts.three ? [S3] : [])]) approve(join(root, p), root, "2026-12-07");
  return buildGraph(root, [join(root, "test")]);
}

// covers: chain/FRD-15/EX-15
test("EX-15: a spec with Blocked by: SPEC-01-1 has a blockedBy edge to it, and only in that direction", () => {
  const g = blocked([]);
  expect(has(g, S2, S1, "blockedBy")).toBe(true);
  expect(has(g, S1, S2, "blockedBy")).toBe(false);
  expect(g.edges.filter((e) => e.kind === "blockedBy").length).toBe(1); // SPEC-01-1 has "none": no edge
  expect(blocked([], { blocker: "SPEC-01-9" }).edges.filter((e) => e.kind === "blockedBy")).toEqual([]); // an invalid name makes none
});

// covers: chain/FRD-15/EX-16
test("EX-16: a spec whose blocker is built is ready", () => {
  const g = blocked(["EX-1"]);
  expect(g.nodes.filter((n) => n.spec?.approved).length).toBe(2); // fixture: both specs are approved
  expect(ready(g)).toEqual([S2]);
});

// covers: chain/FRD-15/EX-17
test("EX-17: a spec whose blocker is not built is not ready, and the blocker is", () => {
  expect(ready(blocked([]))).toEqual([S1]);
});

// covers: chain/FRD-15/EX-18
test("EX-18: a built spec is not listed, an unblocked spec not built is, and the ids are sorted", () => {
  const g = blocked(["EX-1"], { three: true });
  expect(ready(g)).toEqual([S2, S3]);
  expect(ready(g)).not.toContain(S1);
});
