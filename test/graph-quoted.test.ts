import { test, expect } from "bun:test";
import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { buildGraph, builtSpecs, changedQuotes, rested } from "../scripts/graph.ts";

// Tags are built here so this file's own fixtures are not scanned as real tags.
const cov = (s: string) => "cov" + "ers: " + s;
const SPEC = "docs/chain/specs/SPEC-01-1-a.md";
const STATUS = "Status: Approved (2026-12-24)";
const EX1 = "| EX-1 | a |";
const EX2 = "| EX-2 | b |";

type Options = {
  restsOn?: string | null;
  quotedFrom?: string | null;
  frdRows?: string[];
  tags?: string[];
};

// A project in the folder `sub` of a new temporary folder: PRODUCT, the cross-cutting TP, a PRD and TP of the slice, an FRD and a spec resting on the slice TP.
function project(o: Options = {}) {
  const top = mkdtempSync(join(tmpdir(), "scriptorium-graph-quoted-"));
  const restsOn = o.restsOn === undefined ? "../tp/TP-01-a.md" : o.restsOn;
  const quotedFrom = o.quotedFrom === undefined ? "../frd/FRD-01-a.md" : o.quotedFrom;
  const frdRows = (o.frdRows ?? [EX1, EX2]).join("\n");
  const specRows = [EX1, EX2].join("\n");
  const spec = ["# SPEC-01-1-a", "", STATUS, ...(restsOn === null ? [] : ["Rests on: " + restsOn]), "", "## Rows", "", ...(quotedFrom === null ? [] : ["Quoted from: " + quotedFrom, ""]), specRows, "", "## Files", "| Path | Create or change | Holds |", "|---|---|---|", "| `scripts/a.ts` | Create | x |", ""].join("\n");
  const files: Record<string, string> = {
    "sub/docs/PRODUCT.md": "# PRODUCT\n\n" + STATUS + "\n",
    "sub/docs/tp/TP.md": "# TP\n\n" + STATUS + "\n",
    "sub/docs/chain/PRD.md": "# PRD\n\n" + STATUS + "\n",
    "sub/docs/chain/tp/TP-01-a.md": "# TP\n\n" + STATUS + "\n",
    "sub/docs/chain/frd/FRD-01-a.md": "# FRD\n\n" + STATUS + "\n\n" + frdRows + "\n",
    "sub/docs/chain/specs/SPEC-01-1-a.md": spec,
    "sub/test/a.test.ts": (o.tags ?? []).map((t) => "// " + cov("chain/FRD-01/" + t)).join("\n") + "\n",
  };
  for (const [p, t] of Object.entries(files)) {
    mkdirSync(join(top, p, ".."), { recursive: true });
    writeFileSync(join(top, p), t);
  }
  const root = join(top, "sub");
  return { top, root, tests: [join(root, "test")] };
}
const graphOf = (o: Options = {}) => {
  const p = project(o);
  return { ...p, g: buildGraph(p.root, p.tests) };
};
const built = (o: Options = {}) => [...builtSpecs(graphOf(o).g)];

// covers: chain/TP-18/B-1
test("B-1: builtSpecs holds SPEC when both quoted rows are tagged, and not when only EX-1 is", () => {
  expect(built({ tags: ["EX-1", "EX-2"] })).toEqual([SPEC]);
  expect(built({ tags: ["EX-1"] })).toEqual([]);
});

// covers: chain/TP-18/B-1
test("B-1: no Quoted from line and no tag, still resting on the TP, is built because the rows quote no FRD", () => {
  expect(built({ quotedFrom: null, tags: [] })).toEqual([SPEC]);
});

// covers: chain/TP-18/B-1
test("B-1: Quoted from an FRD that does not exist is not built even with both rows tagged", () => {
  expect(built({ quotedFrom: "../frd/FRD-02-b.md", tags: ["EX-1", "EX-2"] })).toEqual([]);
  // a missing path that is not named like an FRD is not covered either
  expect(built({ quotedFrom: "../tp/TP-09-no.md", tags: [] })).toEqual([]);
});

// covers: chain/TP-18/B-1
test("B-1: no Quoted from line falls back to the Rests on line, and a missing or absent Rests on line builds nothing", () => {
  expect(built({ quotedFrom: null, restsOn: "../frd/FRD-01-a.md", tags: [] })).toEqual([]);
  expect(built({ quotedFrom: null, restsOn: "../frd/FRD-01-a.md", tags: ["EX-1", "EX-2"] })).toEqual([SPEC]);
  expect(built({ quotedFrom: null, restsOn: "../tp/TP-09-no.md", tags: [] })).toEqual([]);
  expect(built({ quotedFrom: null, restsOn: "../tp/TP-09-no.md", tags: ["EX-1", "EX-2"] })).toEqual([]);
  expect(built({ quotedFrom: null, restsOn: null, tags: [] })).toEqual([]);
});

// covers: chain/TP-18/B-1
test("B-1: changedQuotes compares a quote with the FRD it quotes, and rested finds the test and files of that row", () => {
  expect(changedQuotes(graphOf({ tags: [] }).g)).toEqual([]);
  const g = graphOf({ frdRows: ["| EX-1 | z |", EX2], tags: ["EX-1"] }).g;
  expect(changedQuotes(g)).toEqual([{ spec: SPEC, id: "EX-1" }]);
  expect(rested(g, SPEC, "EX-1")).toEqual({ tests: ["test/a.test.ts"], files: ["scripts/a.ts"] });
});

// covers: chain/TP-18/B-1
test("B-1: status run from the folder above with a relative root warns for the changed row only, and warns nothing when nothing changed", async () => {
  const linesOf = async (top: string) => {
    const proc = Bun.spawn(["bun", join(import.meta.dir, "..", "scripts", "check.ts"), "status", "sub"], { cwd: top, stdout: "pipe", stderr: "pipe" });
    const [out] = await Promise.all([new Response(proc.stdout).text(), new Response(proc.stderr).text(), proc.exited]);
    return out.split(/\r?\n/);
  };
  const changed = await linesOf(project({ frdRows: ["| EX-1 | z |", EX2], tags: ["EX-1"] }).top);
  expect(changed).toContain("WARN sub/docs/chain/specs/SPEC-01-1-a.md: EX-1 changed; tests that tag it: sub/test/a.test.ts; files it names: scripts/a.ts");
  expect(changed.some((l) => l.includes("EX-2 changed"))).toBe(false);
  const quiet = await linesOf(project({ tags: [] }).top);
  expect(quiet.some((l) => l.includes(" changed;"))).toBe(false);
});

// covers: chain/TP-18/B-1
test("B-1: a spec resting on a TP has no quotes edge and its spec.frd stays empty", () => {
  const { g } = graphOf({ tags: ["EX-1", "EX-2"] });
  expect(g.edges.filter((e) => e.kind === "quotes")).toEqual([]);
  expect(g.nodes.find((n) => n.id === SPEC)!.spec!.frd).toBe("");
});

// covers: chain/TP-18/B-1
test("B-1: a Quoted from line in the wrong case is not built untagged, and built when that path opens", () => {
  expect(built({ quotedFrom: "../frd/FRD-01-A.md", tags: [] })).toEqual([]);
  const p = graphOf({ quotedFrom: "../frd/FRD-01-A.md", tags: ["EX-1", "EX-2"] });
  if (existsSync(join(p.top, "sub", "docs", "chain", "frd", "FRD-01-A.md"))) expect([...builtSpecs(p.g)]).toEqual([SPEC]);
});
