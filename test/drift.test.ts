import { test, expect, spyOn } from "bun:test";
import * as check from "../scripts/check.ts";
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { approve, backfillBlockedBy, clear, driftFails, driftReport, fingerprint, fingerprintV1, normalize, normalizeV1, same } from "../scripts/drift.ts";
import { createHash } from "node:crypto";
import { buildGraph } from "../scripts/graph.ts";

const PRODUCT = "# Product\n\nStatus: Draft\n\n## Summary\n\nA.\n\nLast change: 2026-11-01, x\n\nR-1 the system shall work.\n";
const PRD = "# PRD\n\nStatus: Draft\n\n## Summary\n\nB.\n\nLast change: 2026-11-01, x\n\nThe system shall do RULE-1.\n";

function project() {
  const root = mkdtempSync(join(tmpdir(), "drift-"));
  mkdirSync(join(root, "docs", "chain"), { recursive: true });
  const product = join(root, "docs", "PRODUCT.md");
  const prd = join(root, "docs", "chain", "PRD.md");
  writeFileSync(product, PRODUCT);
  writeFileSync(prd, PRD);
  return { root, product, prd };
}
const rd = (p: string) => readFileSync(p, "utf8");
const edit = (p: string, a: string, b: string) => {
  const t = rd(p);
  expect(t).toContain(a);
  writeFileSync(p, t.replace(a, b));
};
function approved() {
  const p = project();
  approve(p.product, p.root, "2026-11-21");
  approve(p.prd, p.root, "2026-11-21");
  return p;
}
const refuses = (f: () => void, msg: string) => expect(f).toThrow(msg);

// covers: chain/FRD-01/EX-1
test("FRD-01/EX-1: LF, CRLF and trailing spaces give one fingerprint", () => {
  expect(fingerprint(PRD)).toBe(fingerprint(PRD.replace(/\n/g, "\r\n").replace("do RULE-1.", "do RULE-1.  ").replace("B.\r", "B.  \r")));
});

// covers: chain/FRD-01/EX-2
test("FRD-01/EX-2: Status, Approval and Last change lines do not change the fingerprint", () => {
  const b = PRD.replace("Status: Draft", "Status: Approved (2026-11-21)\nApproval: content abc").replace("2026-11-01, x", "2026-11-21, y");
  expect(fingerprint(b)).toBe(fingerprint(PRD));
});

// covers: chain/FRD-01/EX-3
test("FRD-01/EX-3: one changed word changes the fingerprint", () => {
  expect(fingerprint(PRD.replace("shall", "should"))).not.toBe(fingerprint(PRD));
});

// covers: chain/FRD-01/EX-4
// covers: chain/FRD-01/ST-1
test("FRD-01/EX-4: approve writes the Approval line directly under Status, with 12-char hashes", () => {
  const { prd, product } = approved();
  const ls = rd(prd).split("\n");
  expect(ls[2]).toBe("Status: Approved (2026-11-21)");
  expect(ls[3]).toBe("Approval: content " + fingerprint(PRD) + "; rests on ../PRODUCT.md " + fingerprint(PRODUCT));
  expect(ls[3]).toMatch(/^Approval: content [\w-]{12}; rests on \.\.\/PRODUCT\.md [\w-]{12}$/);
  expect(rd(product).split("\n")[3]).toMatch(/^Approval: content [\w-]{12}$/);
});

// covers: chain/FRD-01/EX-5
// covers: chain/FRD-01/DT-2
test("FRD-01/EX-5, DT-2: no Approval line is a warning, not a failure", () => {
  const { root, prd } = approved();
  writeFileSync(
    prd,
    rd(prd)
      .split("\n")
      .filter((l) => !l.startsWith("Approval:"))
      .join("\n"),
  );
  const r = driftFails(root);
  expect(r.fails).toEqual([]);
  expect(r.warnings).toEqual([prd + ": approved without an Approval line; approve it again to record one"]);
});

// covers: chain/FRD-01/EX-6
// covers: chain/FRD-01/DT-3
test("FRD-01/EX-6, DT-3: an edited body fails, even with Last change updated", () => {
  const { root, prd } = approved();
  edit(prd, "shall do", "should do");
  edit(prd, "2026-11-01, x", "2026-11-22, y");
  expect(driftFails(root).fails).toEqual([prd + ": body changed since approval: approve it again"]);
});

// covers: chain/FRD-01/EX-7
// covers: chain/FRD-01/DT-1
test("FRD-01/EX-7, DT-1: only Last change edited passes", () => {
  const { root, prd } = approved();
  edit(prd, "2026-11-01, x", "2026-11-22, y");
  expect(driftFails(root)).toEqual({ fails: [], warnings: [] });
});

// covers: chain/FRD-01/EX-8
// covers: chain/FRD-01/DT-4
test("FRD-01/EX-8, DT-4: an edited parent makes the child suspect", () => {
  const { root, prd, product } = approved();
  edit(product, "shall work", "shall not work");
  expect(driftFails(root).fails).toContain(prd + ": suspect: ../PRODUCT.md changed since approval: clear or approve it again");
  expect(driftReport(root)).toEqual([
    { path: product, cause: "body" },
    { path: prd, cause: "parent", parent: "../PRODUCT.md" },
  ]);
});

// covers: chain/FRD-01/EX-9
test("FRD-01/EX-9: only the parent's Last change edited passes", () => {
  const { root, product } = approved();
  edit(product, "2026-11-01, x", "2026-11-22, y");
  expect(driftFails(root).fails).toEqual([]);
});

// covers: chain/FRD-01/EX-10
// covers: chain/FRD-01/ST-2
test("FRD-01/EX-10: clear rewrites only the parent hashes", () => {
  const { root, prd, product } = approved();
  const before = rd(prd);
  edit(product, "R-1 the system", "R-1 the whole system");
  approve(product, root, "2026-11-22");
  clear(prd, root);
  const after = rd(prd).split("\n");
  expect(after[3]).toBe("Approval: content " + fingerprint(PRD) + "; rests on ../PRODUCT.md " + fingerprint(rd(product)));
  expect(after.filter((_, i) => i !== 3)).toEqual(before.split("\n").filter((_, i) => i !== 3));
  expect(driftFails(root).fails).toEqual([]);
});

// covers: chain/FRD-01/EX-11
// covers: chain/FRD-01/ST-3
test("FRD-01/EX-11: clear is refused for an edited body and leaves the file byte-identical", () => {
  const { root, prd } = approved();
  edit(prd, "shall do", "should do");
  const before = rd(prd);
  refuses(() => clear(prd, root), "body changed since approval: approve it again");
  expect(rd(prd)).toBe(before);
});

// covers: chain/FRD-02/ST-2
test("a superseded document cannot be approved again: write a new document", () => {
  const { root, prd } = project();
  edit(prd, "Status: Draft", "Status: Superseded by ../PRODUCT.md (2026-11-21)");
  refuses(() => approve(prd, root, "2026-11-22"), "no Status line");
});

// covers: chain/FRD-02/DT-3
test("a superseded document is not checked for drift", () => {
  const { root, prd } = approved();
  edit(prd, "B.", "B changed.");
  expect(driftReport(root).some((d) => d.path === prd)).toBe(true);
  edit(prd, "Status: Approved (2026-11-21)", "Status: Superseded by ../PRODUCT.md (2026-11-21)");
  expect(driftReport(root).some((d) => d.path === prd)).toBe(false);
});

// covers: chain/FRD-01/EX-12
// covers: chain/FRD-01/ST-4
// covers: chain/FRD-01/EX-12
test("FRD-01/EX-12: clear is refused for a draft and leaves the file byte-identical", () => {
  const { root, prd } = project();
  refuses(() => clear(prd, root), "not approved: nothing to clear");
  expect(rd(prd)).toBe(PRD);
});

test("a CRLF document keeps its line endings through approve and clear", () => {
  const { root, prd, product } = project();
  writeFileSync(prd, PRD.replace(/\n/g, "\r\n"));
  approve(product, root, "2026-11-21");
  approve(prd, root, "2026-11-21");
  edit(product, "R-1 the", "R-1 a");
  clear(prd, root);
  expect(rd(prd).replace(/\r\n/g, "")).not.toContain("\n");
});

test("the CLI exits 0 on pass, 1 on drift, 2 on bad usage", () => {
  const { root, prd, product } = approved();
  const run = (...a: string[]) => Bun.spawnSync(["bun", join(import.meta.dir, "..", "scripts", "drift.ts"), ...a]).exitCode;
  expect(run("check", prd, root)).toBe(0);
  edit(product, "R-1 the", "R-1 a");
  expect(run("check", prd, root)).toBe(1);
  expect(run("bogus")).toBe(2);
});

const TABLE = "\n| ID | Text |\n|---|---|\n| EX-1 | the first row |\n| EX-2 | the second row |\n";
function approvedWithTable() {
  const p = project();
  writeFileSync(p.prd, PRD + TABLE);
  approve(p.product, p.root, "2026-11-21");
  approve(p.prd, p.root, "2026-11-21");
  return p;
}

// covers: chain/FRD-08/EX-8
test("FRD-08/EX-8: padded tables, extra blank lines and runs of spaces are not drift", () => {
  const { root, prd } = approvedWithTable();
  expect(driftFails(root).fails).toEqual([]);
  edit(prd, "|---|---|", "| --- | --- |");
  edit(prd, "| EX-1 | the first row |", "|  EX-1  |  the first   row  |");
  edit(prd, "The system shall do RULE-1.", "\n\nThe  system shall   do RULE-1.\n\n");
  expect(driftFails(root).fails).toEqual([]);
});

// covers: chain/FRD-08/EX-9
test("FRD-08/EX-9: one changed word of a row is still drift", () => {
  const { root, prd } = approvedWithTable();
  edit(prd, "|---|---|", "| --- | --- |"); // formatting alone passes, as above
  edit(prd, "the second row", "the third row");
  const r = driftFails(root).fails;
  expect(r.length).toBe(1);
  expect(r[0]).toContain("body changed since approval");
});

// covers: chain/FRD-08/EX-10
test("FRD-08/EX-10: a document approved before the change, with no change since, is not drift", () => {
  // OLD is a document and the stored fingerprint its text had before the formatting rule; nothing in it changed since.
  const OLD = "# Product\n\nStatus: Draft\n\n## Summary\n\nA.\n\nLast change: 2026-11-01, x\n\n| a | b |\n|---|---|\n| one | two |\n\nR-1 the system shall work.\n";
  const stored = "BVN8Iy58CAc4";
  const root = mkdtempSync(join(tmpdir(), "drift-old-"));
  mkdirSync(join(root, "docs"), { recursive: true });
  const product = join(root, "docs", "PRODUCT.md");
  const approvedText = OLD.replace("Status: Draft", "Status: Approved (2026-11-01)\nApproval: content " + stored);
  writeFileSync(product, approvedText);
  expect(driftFails(root).fails).toEqual([]);
  writeFileSync(product, approvedText.replace("one | two", "one | three")); // mutant: a real change still fails
  expect(driftFails(root).fails.length).toBe(1);
});

const LINKS = "Links: [Asana](https://app.asana.com/1/1/project/2/task/3)";
const withLinks = (text: string) => text.replace(/^(Approval:.*\n)/m, "$1" + LINKS + "\n");

// covers: chain/FRD-08/EX-12
test("FRD-08/EX-12: a Links header line added to an approved document is not drift", () => {
  const { root, product } = approved();
  expect(driftFails(root).fails).toEqual([]);
  writeFileSync(product, withLinks(rd(product)));
  expect(rd(product)).toContain(LINKS);
  expect(driftFails(root).fails).toEqual([]);
  edit(product, "R-1 the system shall work.", "R-1 the system should work."); // mutant: a real change beside the Links line is still drift
  // the PRD resting on the PRODUCT is suspect too, so the check is for the PRODUCT line, not a count
  expect(driftFails(root).fails.some((f) => f.includes("PRODUCT.md") && f.includes("body changed since approval"))).toBe(true);
});

// covers: chain/FRD-08/EX-12
test("FRD-08/EX-12: a document approved before the Links line existed, with the earlier fingerprint, still matches after it is added", () => {
  const OLD = "# Product\n\nStatus: Draft\n\n## Summary\n\nA.\n\nLast change: 2026-11-01, x\n\n| a | b |\n|---|---|\n| one | two |\n\nR-1 the system shall work.\n";
  const stored = "BVN8Iy58CAc4"; // the earlier form of the fingerprint of OLD, frozen
  const root = mkdtempSync(join(tmpdir(), "drift-links-"));
  mkdirSync(join(root, "docs"), { recursive: true });
  const product = join(root, "docs", "PRODUCT.md");
  const approvedText = OLD.replace("Status: Draft", "Status: Approved (2026-11-01)\nApproval: content " + stored);
  writeFileSync(product, approvedText);
  expect(driftFails(root).fails).toEqual([]);
  writeFileSync(product, withLinks(approvedText));
  expect(driftFails(root).fails).toEqual([]);
});

// covers: chain/FRD-08/EX-18
test("FRD-08/EX-18: a Links line below the first heading is drift", () => {
  const { root, product } = approved();
  edit(product, "## Summary\n", "## Summary\n" + LINKS + "\n");
  const r = driftFails(root).fails;
  expect(r.some((f) => f.includes("PRODUCT.md") && f.includes("body changed since approval"))).toBe(true);
});

// covers: chain/FRD-08/EX-19
test("FRD-08/EX-19: a second Links line in the header is drift, and a change of the first one is not", () => {
  const { root, product } = approved();
  writeFileSync(product, withLinks(rd(product)));
  expect(driftFails(root).fails).toEqual([]); // the first header Links line is left out
  edit(product, "app.asana.com/1/1/project/2/task/3", "app.asana.com/9/9/project/9/task/9");
  expect(driftFails(root).fails).toEqual([]); // and so is a change of it
  const first = LINKS.replace("1/1/project/2/task/3", "9/9/project/9/task/9");
  edit(product, first + "\n", first + "\nLinks: [Other](https://app.asana.com/1/1/1)\n");
  const r = driftFails(root).fails;
  expect(r.some((f) => f.includes("PRODUCT.md") && f.includes("body changed since approval"))).toBe(true);
});

// covers: chain/FRD-08/EX-26
test("FRD-08/EX-26: a body line that starts with Approval: or Status: is drift", () => {
  for (const [line, anchor] of [
    ["Approval: the owner agreed to 10 places", "## Summary\n"],
    ["Status: Approved by the owner on a call", "## Summary\n"],
  ] as const) {
    const { root, product } = approved();
    edit(product, anchor, anchor + line + "\n");
    const r = driftFails(root).fails;
    expect([line, r.some((f) => f.includes("PRODUCT.md") && f.includes("body changed since approval"))]).toEqual([line, true]);
  }
  const { root } = approved(); // mutant: untouched, no drift
  expect(driftFails(root).fails).toEqual([]);
});

// covers: chain/FRD-08/EX-27
test("FRD-08/EX-27: a document approved before this change, with Status and Approval only in its header, is not drift in either fingerprint form", () => {
  const doc = "# Product\n\nStatus: Approved (2026-11-01)\nApproval: content PLACEHOLDER\n\n## Summary\n\nA.\n\nLast change: 2026-11-01, x\n\n| a | b |\n|---|---|\n| one | two |\n\nR-1 the system shall work.\n";
  // both stored values were taken from the fingerprint code of the day: the earlier form, and the form with formatting ignored
  for (const [form, stored] of [
    ["earlier", "BVN8Iy58CAc4"],
    ["current", "WI0pREjVV2i_"],
  ] as const) {
    const root = mkdtempSync(join(tmpdir(), "drift-header-"));
    mkdirSync(join(root, "docs"), { recursive: true });
    const product = join(root, "docs", "PRODUCT.md");
    writeFileSync(product, doc.replace("PLACEHOLDER", stored));
    expect([form, driftFails(root).fails]).toEqual([form, []]);
    writeFileSync(product, doc.replace("PLACEHOLDER", stored).replace("one | two", "one | three")); // mutant: a real change still fails
    expect([form, driftFails(root).fails.length]).toEqual([form, 1]);
  }
});

// covers: ops/REQ-45/LD-3
test("LD-3: driftReport reads the chain once, however many approved documents there are", () => {
  const p = approved();
  const cs = spyOn(check, "chainStatus");
  try {
    expect(driftReport(p.root)).toEqual([]);
    expect(cs.mock.calls.length).toBe(1);
  } finally {
    cs.mockRestore();
  }
});

// SPEC-01-11: fingerprints stay as they were, and are fast. The functions below are the ones before the speed fix, frozen, as an oracle outside the new code.
const OLD_STATUS = /^\**Status:?\**\s*(Draft|Approved)/i;
const OLD_APPROVAL = /^Approval: /;
const oldHeader = (lines: string[], key: string | RegExp): number => {
  const i = lines.findIndex((l) => (typeof key === "string" ? l.startsWith(key + ":") : key.test(l)));
  const h = lines.findIndex((l) => /^## /.test(l));
  return i >= 0 && (h < 0 || i < h) ? i : -1;
};
function oldNormalizeV1(text: string): string {
  return text
    .split(/\r?\n/)
    .map((l) => l.replace(/\s+$/, ""))
    .filter((l, i, all) => !/^Last change:/.test(l) && ![oldHeader(all, "Links"), oldHeader(all, OLD_STATUS), oldHeader(all, OLD_APPROVAL)].includes(i))
    .join("\n")
    .trim();
}
function oldNormalize(text: string): string {
  return oldNormalizeV1(text)
    .split("\n")
    .map((l) => l.replace(/ {2,}/g, " "))
    .filter((l) => l.trim() !== "")
    .map((l) =>
      /^\s*\|[\s:|-]*-[\s:|-]*\|\s*$/.test(l)
        ? "|" +
          l
            .trim()
            .slice(1, -1)
            .split("|")
            .map(() => "---")
            .join("|") +
          "|"
        : l,
    )
    .join("\n");
}
const oldHash = (s: string) => createHash("sha256").update(s).digest("base64url").slice(0, 12);

// covers: chain/FRD-01/EX-59
test("EX-59: the fingerprint of a text of 20,000 lines takes under 2 s", () => {
  const head = ["# Doc", "", "Status: Approved (2026-12-04)", "Approval: content abc", "Links: x", ""];
  const body = Array.from({ length: 20_000 - head.length }, (_, i) => "line " + i + " of the body");
  const text = [...head, ...body].join("\n");
  expect(text.split("\n").length).toBe(20_000);
  const t0 = performance.now();
  const f = fingerprint(text);
  const ms = performance.now() - t0;
  expect(f.length).toBe(12);
  expect(ms).toBeLessThan(2000);
});

// covers: chain/FRD-01/EX-59
// property: chain/FRD-01/EX-59
test("EX-59: for 400 seeded random texts, normalizeV1, normalize and both fingerprints equal the frozen old functions", () => {
  let s = 20260512; // mulberry32, seeded
  const rnd = () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const POOL = [
    "Status: Draft",
    "Status: Approved (2026-12-04)",
    "**Status:** Draft",
    "Approval: content abc",
    "Links: a.md",
    "Last change: 2026-12-04, x",
    "## Heading",
    "# Title",
    "",
    "   ",
    "text  with   spaces   ",
    "| a | b |",
    "|---|---|",
    "| :--- | ---: |",
    "body line",
    "Links: second",
    "Status: Approved",
    "tab\there",
  ];
  for (let n = 0; n < 400; n++) {
    const eol = rnd() < 0.3 ? "\r\n" : "\n";
    const text = Array.from({ length: Math.floor(rnd() * 40) }, () => POOL[Math.floor(rnd() * POOL.length)]).join(eol);
    expect([n, normalizeV1(text)]).toEqual([n, oldNormalizeV1(text)]);
    expect([n, normalize(text)]).toEqual([n, oldNormalize(text)]);
    expect([n, fingerprint(text)]).toEqual([n, oldHash(oldNormalize(text))]);
    expect([n, fingerprintV1(text)]).toEqual([n, oldHash(oldNormalizeV1(text))]);
  }
});

// SPEC-13-1 (REQ-44, D-55): the record of a spec lists the rows it quotes and the rows those name, and no hash of the whole FRD.
const SUM13 = "## Summary\n\ns\n\nLast change: 2026-12-04, written\n";
const EX1 = "| EX-1 | RULE-1 | positive | g | w | t |";
const FRD13 =
  "# FRD-01: x\n\nStatus: Draft\nRests on: ../PRD.md\n\n" +
  SUM13 +
  "\n## Behavior\n\n| ID | Kind | Requirement |\n|---|---|---|\n| FR-CHAIN-01-1 | WHEN | the system shall x |\n| FR-CHAIN-01-2 | WHEN | the system shall y |\n" +
  "\n## Rules and examples\n\n| ID | Rule | Covers |\n|---|---|---|\n| RULE-1 | A rule that holds. | FR-CHAIN-01-1 |\n| RULE-2 | Another rule. | FR-CHAIN-01-2 |\n" +
  "\n| Example | Rule | Kind | Given | When | Then |\n|---|---|---|---|---|---|\n" +
  EX1 +
  "\n| EX-9 | RULE-2 | positive | g | w | t |\n";
const SPEC13 =
  "# SPEC-01-1: x\n\nStatus: Draft\nRests on: ../frd/FRD-01-a.md\n\n" +
  SUM13 +
  "\n## Rows\n\n" +
  EX1 +
  "\n\n## Files\n| Path | Create or change | Holds |\n|---|---|---|\n| `scripts/a.ts` | Create | x |\n\n## Tests first\nEX-1\n\n## Build\nb\n\n## Done when\n`bun test`\n\n## Out of scope\nn\n\n## Open questions\nNone\n";
function chain13(pin?: number) {
  const root = mkdtempSync(join(tmpdir(), "drift13-"));
  const files: Record<string, string> = { "docs/PRODUCT.md": "# P\n\nStatus: Draft\n\n" + SUM13, "docs/chain/PRD.md": "# PRD\n\nStatus: Draft\n\n" + SUM13, "docs/chain/frd/FRD-01-a.md": FRD13, "docs/chain/specs/SPEC-01-1-a.md": SPEC13 };
  if (pin) files[".scriptorium/config.json"] = '{"format":' + pin + "}";
  for (const [p, t] of Object.entries(files)) {
    mkdirSync(join(root, p, ".."), { recursive: true });
    writeFileSync(join(root, p), t);
  }
  const spec = join(root, "docs/chain/specs/SPEC-01-1-a.md");
  for (const d of ["docs/PRODUCT.md", "docs/chain/PRD.md", "docs/chain/frd/FRD-01-a.md"]) approve(join(root, d), root, "2026-12-04");
  approve(spec, root, "2026-12-04");
  return {
    root,
    line: rd(spec)
      .split("\n")
      .find((l) => l.startsWith("Approval: "))!,
  };
}
const rowsRecord = /^Approval: content \S+; rows \.\.\/frd\/FRD-01-a\.md FR-CHAIN-01-1=\S+,RULE-1=\S+,EX-1=\S+$/;

// covers: chain/FRD-13/EX-3
test("EX-3: approving a spec lists the hash of the row it quotes and of the rows that row names, followed through, and no hash of the whole FRD", () => {
  const { root, line } = chain13();
  expect(line).toMatch(rowsRecord); // in the order of the FRD; EX-9, which nothing names, and FR-CHAIN-01-2 are absent
  expect(line).not.toContain("rests on");
  const nodes = new Map(buildGraph(root, []).nodes.map((n) => [n.id, n.hash]));
  const f = "docs/chain/frd/FRD-01-a.md#";
  expect(line.split("; rows ")[1]).toBe("../frd/FRD-01-a.md FR-CHAIN-01-1=" + nodes.get(f + "FR-CHAIN-01-1") + ",RULE-1=" + nodes.get(f + "RULE-1") + ",EX-1=" + nodes.get(f + "EX-1"));
});

// covers: chain/FRD-13/EX-17
test("EX-17: a project pinned to format 5 gets the same row record", () => {
  const { line } = chain13(5);
  expect(line).toMatch(rowsRecord);
  expect(line).not.toContain("rests on");
});

// SPEC-13-2 (REQ-44): a spec with a row record is suspect only when a row it lists changed. The chain is the one of SPEC-13-1: the spec quotes EX-1, which names RULE-1, which covers FR-CHAIN-01-1.
const EX9 = "| EX-9 | RULE-2 | positive | g | w | t |";
function after13(edit: (frd: string) => string) {
  const { root } = chain13();
  const frd = join(root, "docs/chain/frd/FRD-01-a.md");
  const before = rd(frd);
  const next = edit(before);
  expect(next).not.toBe(before); // the edit did something
  writeFileSync(frd, next);
  const fails = driftFails(root).fails.map((f) => f.replaceAll("\\", "/"));
  return { spec: fails.filter((f) => f.includes("SPEC-01-1-a.md")), fails, root };
}

// covers: chain/FRD-13/EX-1
test("EX-1: a new row in the FRD leaves the spec passing", () => {
  expect(after13((t) => t.replace(EX9, EX9 + "\n| EX-10 | RULE-2 | positive | g | w | t |")).spec).toEqual([]);
});

// covers: chain/FRD-13/EX-2
test("EX-2: a row the spec neither quotes nor names, reworded, leaves the spec passing", () => {
  expect(after13((t) => t.replace(EX9, "| EX-9 | RULE-2 | positive | g | w | reworded |")).spec).toEqual([]);
});

// covers: chain/FRD-13/EX-5
test("EX-5: the quoted row changes: the spec is suspect and the failure names EX-1", () => {
  const r = after13((t) => t.replace(EX1, "| EX-1 | RULE-1 | positive | g | w | changed |")).spec;
  expect(r.length).toBe(1);
  expect(r[0]).toContain("suspect");
  expect(r[0]).toContain("EX-1");
});

// covers: chain/FRD-13/EX-6
test("EX-6: the row it names changes while the quoted row does not: suspect, naming RULE-1", () => {
  const r = after13((t) => t.replace("A rule that holds.", "A rule that no longer holds.")).spec;
  expect(r.length).toBe(1);
  expect(r[0]).toContain("suspect");
  expect(r[0]).toContain("RULE-1");
});

// covers: chain/FRD-13/EX-7
test("EX-7: the quoted row is removed: suspect, naming EX-1 as missing", () => {
  const r = after13((t) => t.replace(EX1 + "\n", "")).spec;
  expect(r.length).toBe(1);
  expect(r[0]).toContain("suspect");
  expect(r[0]).toContain("EX-1");
  expect(r[0]).toContain("missing");
});

// covers: chain/FRD-13/EX-8
test("EX-8: runs of spaces, blank lines and line endings in the quoted row change nothing", () => {
  const spaced = after13((t) => t.replace(EX1, "\n| EX-1   | RULE-1    | positive | g | w | t |\n").replace(/\n/g, "\r\n"));
  expect(spaced.spec).toEqual([]);
});

// covers: chain/FRD-13/EX-4
test("EX-4: a PRD row reworded makes its FRD suspect, because only a spec has a row record", () => {
  const { root } = chain13();
  const prd = join(root, "docs/chain/PRD.md");
  writeFileSync(prd, rd(prd) + "\n| R-1 | reworded |\n");
  const fails = driftFails(root).fails.map((f) => f.replaceAll("\\", "/"));
  const frd = fails.filter((f) => f.includes("/frd/FRD-01-a.md: "));
  expect(frd.length).toBe(1);
  expect(frd[0]).toContain("suspect");
});

// SPEC-13-2: one status run builds the graph once, though a spec has a row record. The counter wraps buildGraph in an in-memory copy of graph.ts.
const GRAPHS = String.raw`import { plugin } from "bun";
plugin({
  name: "count-buildGraph",
  setup(build) {
    build.onLoad({ filter: /scripts.graph\.ts$/ }, async (args) => {
      const src = (await Bun.file(args.path).text()).replace(/^#![^\n]*\n/, "");
      const head = "export function buildGraph(";
      if (!src.includes(head)) throw new Error("buildGraph signature not found");
      const pre = "let __n = 0;\nprocess.on('exit', () => console.error('BUILDGRAPH_CALLS=' + __n));\n";
      return { contents: pre + src.replace(head, "function __buildGraph(") + "\nexport const buildGraph: typeof __buildGraph = (...a) => (__n++, __buildGraph(...a));\n", loader: "ts" };
    });
  },
});
`;

// covers: chain/FRD-13/EX-5
test("a status run over a chain with a row-record spec builds the graph once", async () => {
  const { root } = chain13();
  const plug = join(mkdtempSync(join(tmpdir(), "drift13-count-")), "count.js");
  writeFileSync(plug, GRAPHS);
  const proc = Bun.spawn(["bun", "--preload", plug, join(import.meta.dir, "..", "scripts", "check.ts"), "status", root], { stdout: "pipe", stderr: "pipe" });
  const [err] = await Promise.all([new Response(proc.stderr).text(), new Response(proc.stdout).text(), proc.exited]);
  expect(Number(/BUILDGRAPH_CALLS=(\d+)/.exec(err)?.[1])).toBe(1);
});

// SPEC-13-3 (REQ-44): clear rewrites the rows, and records of the old form keep working.
const paths13 = (root: string) => ({ frd: join(root, "docs/chain/frd/FRD-01-a.md"), spec: join(root, "docs/chain/specs/SPEC-01-1-a.md") });
const edit13 = (root: string, from: string, to: string) => {
  const f = paths13(root).frd;
  writeFileSync(f, rd(f).replace(from, to));
};
const approvalAt = (text: string) => text.split("\n").findIndex((l) => l.startsWith("Approval: "));
const specFails13 = (root: string) =>
  driftFails(root)
    .fails.map((f) => f.replaceAll("\\", "/"))
    .filter((f) => f.includes("SPEC-01-1-a.md"));
// the spec as an older Scriptorium approved it: the hash of the whole FRD, no rows
function oldForm(root: string) {
  const { frd, spec } = paths13(root);
  const ls = rd(spec).split("\n");
  const i = approvalAt(rd(spec));
  ls[i] = ls[i]!.split("; rows ")[0] + "; rests on ../frd/FRD-01-a.md " + fingerprint(rd(frd));
  writeFileSync(spec, ls.join("\n"));
}

// covers: chain/FRD-13/EX-9
test("EX-9: clearing a spec suspect by EX-1 changes only the row hashes of its Approval line, and the spec then passes", () => {
  const { root } = chain13();
  const { spec } = paths13(root);
  const before = rd(spec).split("\n");
  edit13(root, EX1, "| EX-1 | RULE-1 | positive | g | w | changed |");
  expect(specFails13(root).length).toBe(1); // suspect first
  clear(spec, root);
  const after = rd(spec).split("\n");
  const i = approvalAt(rd(spec));
  expect(after.filter((_, k) => k !== i)).toEqual(before.filter((_, k) => k !== i)); // no other line changes
  const [b, a] = [before[i]!, after[i]!];
  expect(a).toMatch(rowsRecord);
  expect(a.split(";")[0]).toBe(b.split(";")[0]); // content hash as it was
  expect(a.match(/(\w[\w-]*)=/g)).toEqual(b.match(/(\w[\w-]*)=/g)); // the same rows, in the same order
  expect(a).not.toBe(b);
  expect(specFails13(root)).toEqual([]);
});

// covers: chain/FRD-13/EX-10
test("EX-10: clear is refused when the body of the spec changed, and the file is untouched", () => {
  const { root } = chain13();
  const { spec } = paths13(root);
  edit13(root, EX1, "| EX-1 | RULE-1 | positive | g | w | changed |");
  writeFileSync(spec, rd(spec).replace("## Out of scope\nn\n", "## Out of scope\nn, edited\n"));
  const before = rd(spec);
  expect(() => clear(spec, root)).toThrow("body changed since approval: approve it again");
  expect(rd(spec)).toBe(before);
});

// covers: chain/FRD-13/EX-15
test("EX-15: a spec with the old whole-FRD record passes while the FRD is unchanged", () => {
  const { root } = chain13();
  oldForm(root);
  expect(rd(paths13(root).spec)).toContain("; rests on ../frd/FRD-01-a.md");
  expect(specFails13(root)).toEqual([]);
});

// covers: chain/FRD-13/EX-16
test("EX-16: the same spec is suspect when any row of the FRD is reworded, and the failure names the FRD", () => {
  const { root } = chain13();
  oldForm(root);
  edit13(root, EX9, "| EX-9 | RULE-2 | positive | g | w | reworded |");
  const f = specFails13(root);
  expect(f.length).toBe(1);
  expect(f[0]).toContain("suspect");
  expect(f[0]).toContain("../frd/FRD-01-a.md");
  expect(f[0]).not.toContain("#");
});

// covers: chain/FRD-13/EX-18
test("EX-18: clearing a spec suspect with the old record writes the rows and changes no other line", () => {
  const { root } = chain13();
  const { spec } = paths13(root);
  oldForm(root);
  edit13(root, EX9, "| EX-9 | RULE-2 | positive | g | w | reworded |");
  const before = rd(spec).split("\n");
  clear(spec, root);
  const after = rd(spec).split("\n");
  const i = approvalAt(rd(spec));
  expect(after[i]).toMatch(rowsRecord);
  expect(after.filter((_, k) => k !== i)).toEqual(before.filter((_, k) => k !== i));
  expect(specFails13(root)).toEqual([]);
});

// SPEC-13-5 (REQ-44): `drift.ts rewrite-records [root]` rewrites the old record of each spec that is not suspect, at any pin, and lists each suspect spec untouched.
function rewrite(root: string) {
  const p = Bun.spawnSync(["bun", join(import.meta.dir, "..", "scripts", "drift.ts"), "rewrite-records", root], { cwd: root });
  return { code: p.exitCode, out: (p.stdout.toString() + p.stderr.toString()).replaceAll("\\", "/") };
}
// A second FRD and a spec on it, approved, in the old form.
function second13(root: string) {
  const frd = join(root, "docs/chain/frd/FRD-02-b.md"),
    spec = join(root, "docs/chain/specs/SPEC-02-1-b.md");
  writeFileSync(frd, FRD13.replaceAll("FRD-01", "FRD-02").replaceAll("FR-CHAIN-01", "FR-CHAIN-02"));
  writeFileSync(spec, SPEC13.replace("SPEC-01-1", "SPEC-02-1").replace("FRD-01-a.md", "FRD-02-b.md"));
  approve(frd, root, "2026-12-04");
  approve(spec, root, "2026-12-04");
  const ls = rd(spec).split("\n");
  const i = approvalAt(rd(spec));
  ls[i] = ls[i]!.split("; rows ")[0] + "; rests on ../frd/FRD-02-b.md " + fingerprint(rd(frd));
  writeFileSync(spec, ls.join("\n"));
  return { frd, spec };
}

// covers: chain/FRD-13/EX-19
test("EX-19: at format 5, a spec that is not suspect gets the row record and no other line changes", () => {
  const { root } = chain13(5);
  const { spec } = paths13(root);
  oldForm(root);
  const before = rd(spec).split("\n");
  const r = rewrite(root);
  expect(r.code).toBe(0);
  const after = rd(spec).split("\n");
  const i = approvalAt(rd(spec));
  expect(after[i]).toMatch(rowsRecord);
  expect(after[i]!.split(";")[0]).toBe(before[i]!.split(";")[0]); // the body fingerprint is the same
  expect(after.filter((_, k) => k !== i)).toEqual(before.filter((_, k) => k !== i));
  expect(specFails13(root)).toEqual([]);
});

// covers: chain/FRD-13/EX-20
test("EX-20: a suspect spec is left as it is and listed", () => {
  const { root } = chain13(5);
  const { spec } = paths13(root);
  oldForm(root);
  const two = second13(root);
  writeFileSync(two.frd, rd(two.frd).replace(EX9, "| EX-9 | RULE-2 | positive | g | w | reworded |")); // the second spec is now suspect
  const fails = driftFails(root).fails.map((f) => f.replaceAll("\\", "/"));
  expect(fails.some((f) => f.includes("SPEC-02-1-b.md") && f.includes("suspect"))).toBe(true); // the premise: it is suspect, the first spec is not
  expect(fails.some((f) => f.includes("SPEC-01-1-a.md"))).toBe(false);
  const [mineBefore, suspectBefore] = [rd(spec), rd(two.spec)];
  const r = rewrite(root);
  expect(r.code).toBe(0);
  expect(rd(two.spec)).toBe(suspectBefore);
  expect(r.out).toContain("left as it is");
  expect(r.out).toContain("SPEC-02-1-b.md");
  expect(rd(spec)).not.toBe(mineBefore); // the other spec, not suspect, was rewritten
  expect(rd(spec).split("\n")[approvalAt(rd(spec))]).toMatch(rowsRecord);
});

// covers: chain/FRD-13/EX-19
test("EX-19: a second run rewrites and prints nothing, and a spec already in row form is not rewritten", () => {
  const { root } = chain13(5);
  const { spec } = paths13(root);
  oldForm(root);
  expect(rewrite(root).out).toContain("rewritten: ");
  const once = rd(spec);
  const again = rewrite(root);
  expect(again.code).toBe(0);
  expect(again.out).not.toContain("rewritten");
  expect(rd(spec)).toBe(once);
  const fresh = chain13(5); // approved in the row form from the start
  const before = rd(paths13(fresh.root).spec);
  expect(rewrite(fresh.root).out).not.toContain("rewritten");
  expect(rd(paths13(fresh.root).spec)).toBe(before);
});

// covers: chain/FRD-13/EX-19
test("EX-19: a spec resting on a request, whose record has no rows to list, is neither rewritten nor reported", () => {
  const { root } = chain13(5);
  const { spec } = paths13(root);
  const reqPath = join(root, "docs/requests/REQ-1-x.md");
  mkdirSync(join(root, "docs/requests"), { recursive: true });
  writeFileSync(reqPath, "# REQ-1: x\n\nStatus: Accepted\n\n" + SUM13);
  writeFileSync(spec, rd(spec).replace("Rests on: ../frd/FRD-01-a.md", "Rests on: ../../requests/REQ-1-x.md"));
  approve(spec, root, "2026-12-04");
  const before = rd(spec);
  expect(rewrite(root).out).not.toContain("SPEC-01-1-a.md");
  expect(rd(spec)).toBe(before);
});

// SPEC-15-1 (REQ-43): the Blocked by header line is left out of the fingerprint, as Links is.
const addBlocked = (root: string, build = "b") => {
  const { spec } = paths13(root);
  const t = rd(spec)
    .replace("Rests on: ../frd/FRD-01-a.md\n", "Rests on: ../frd/FRD-01-a.md\nBlocked by: none\n")
    .replace("## Build\nb\n", "## Build\n" + build + "\n");
  expect(t).not.toBe(rd(spec));
  writeFileSync(spec, t);
};

// covers: chain/FRD-15/EX-13
test("EX-13: adding a Blocked by: none line to an approved spec leaves it passing", () => {
  const { root } = chain13();
  addBlocked(root);
  expect(specFails13(root)).toEqual([]);
});

// covers: chain/FRD-15/EX-14
test("EX-14: the same line plus a changed word of the Build section fails: body changed since approval", () => {
  const { root } = chain13();
  addBlocked(root, "changed");
  const f = specFails13(root);
  expect(f.length).toBe(1);
  expect(f[0]).toContain("body changed since approval");
});

// SPEC-01-8 backfill (REQ-43, LD-5): `backfillBlockedBy(root)` and `drift.ts backfill-blocked-by [root]` insert "Blocked by: none" into each spec header that lacks it.
const SPEC8 = (head: string, body = "") => "# SPEC-01-1: x\n\nStatus: Draft\n" + head + "\n\n## Summary\n\ns\n\nLast change: 2026-12-07, x\n\n## Rows\n\nr\n\n## Build\nb\n" + body;
const posix = (ps: string[]) => ps.map((p) => p.replaceAll("\\", "/")).sort();
function tree8() {
  const root = mkdtempSync(join(tmpdir(), "backfill-"));
  const files: Record<string, string> = {
    "docs/ops/specs/SPEC-01-1-a.md": SPEC8("Rests on: ../frd/FRD-01-a.md"),
    "docs/chain/specs/SPEC-01-2-b.md": SPEC8("Fix of: SPEC-01-1\nRests on: ../frd/FRD-01-a.md"),
    "docs/chain/specs/SPEC-01-3-c.md": SPEC8("Rests on: ../frd/FRD-01-a.md\nBlocked by: SPEC-01-1"),
    "docs/chain/specs/SPEC-01-4-d.md": SPEC8("Rests on: ../frd/FRD-01-a.md", "Blocked by: none\n"), // the line is in the body, not the header
    "docs/chain/specs/SPEC-01-5-e.md": SPEC8("Links: none"), // neither Fix of nor Rests on: skipped
    "examples/demo/specs/SPEC-01-1-f.md": SPEC8("Rests on: ../frd/FRD-01-a.md").replaceAll("\n", "\r\n"),
    "test/fixtures/x/specs/SPEC-01-1-g.md": SPEC8("Rests on: ../frd/FRD-01-a.md"),
    "docs/chain/frd/SPEC-01-9-not-in-specs.md": SPEC8("Rests on: ../frd/FRD-01-a.md"), // not in a specs folder
  };
  for (const [p, t] of Object.entries(files)) {
    mkdirSync(join(root, p, ".."), { recursive: true });
    writeFileSync(join(root, p), t);
  }
  return { root, files, at: (p: string) => readFileSync(join(root, p), "utf8") };
}
const CHANGED8 = ["docs/ops/specs/SPEC-01-1-a.md", "docs/chain/specs/SPEC-01-2-b.md", "docs/chain/specs/SPEC-01-4-d.md", "examples/demo/specs/SPEC-01-1-f.md", "test/fixtures/x/specs/SPEC-01-1-g.md"];

// covers: backfill/LD-5
test("LD-5: the line lands under Rests on, or under Fix of when the spec has one, and exactly the specs that lacked it are returned", () => {
  const t = tree8();
  const done = backfillBlockedBy(t.root);
  expect(posix(done).map((p) => CHANGED8.find((c) => p.endsWith(c)))).toEqual([...CHANGED8].sort());
  expect(t.at("docs/ops/specs/SPEC-01-1-a.md")).toBe(t.files["docs/ops/specs/SPEC-01-1-a.md"].replace("Rests on: ../frd/FRD-01-a.md\n", "Rests on: ../frd/FRD-01-a.md\nBlocked by: none\n"));
  expect(t.at("docs/chain/specs/SPEC-01-2-b.md")).toContain("Fix of: SPEC-01-1\nBlocked by: none\nRests on: ../frd/FRD-01-a.md\n");
  expect(t.at("docs/chain/specs/SPEC-01-4-d.md")).toContain("Rests on: ../frd/FRD-01-a.md\nBlocked by: none\n\n## Summary"); // a line in the body does not count
});

// covers: backfill/LD-5
test("LD-5: a spec that has the line, a spec with neither Fix of nor Rests on and a file outside a specs folder are left byte for byte", () => {
  const t = tree8();
  backfillBlockedBy(t.root);
  for (const p of ["docs/chain/specs/SPEC-01-3-c.md", "docs/chain/specs/SPEC-01-5-e.md", "docs/chain/frd/SPEC-01-9-not-in-specs.md"]) expect([p, t.at(p)]).toEqual([p, t.files[p]]);
});

// covers: backfill/LD-5
test("LD-5: a CRLF spec keeps CRLF and gets the line with CRLF", () => {
  const t = tree8();
  backfillBlockedBy(t.root);
  const p = "examples/demo/specs/SPEC-01-1-f.md";
  expect(t.at(p)).toBe(t.files[p].replace("Rests on: ../frd/FRD-01-a.md\r\n", "Rests on: ../frd/FRD-01-a.md\r\nBlocked by: none\r\n"));
  expect(t.at(p).replaceAll("\r\n", "")).not.toContain("\n");
});

// covers: backfill/LD-5
test("LD-5: an approved spec has the same fingerprint before and after, and its drift check still passes", () => {
  const { root } = chain13();
  const { spec } = paths13(root);
  const before = rd(spec);
  expect(specFails13(root)).toEqual([]);
  const done = backfillBlockedBy(root);
  expect(posix(done).some((p) => p.endsWith("docs/chain/specs/SPEC-01-1-a.md"))).toBe(true);
  expect(rd(spec)).toContain("Blocked by: none\n");
  expect(fingerprint(rd(spec))).toBe(fingerprint(before));
  expect(specFails13(root)).toEqual([]);
});

// covers: backfill/LD-5
test("LD-5: a second run changes and returns nothing", () => {
  const t = tree8();
  expect(backfillBlockedBy(t.root).length).toBeGreaterThan(0);
  const after = Object.keys(t.files).map((p) => t.at(p));
  expect(backfillBlockedBy(t.root)).toEqual([]);
  expect(Object.keys(t.files).map((p) => t.at(p))).toEqual(after);
});

// covers: backfill/LD-5
test("LD-5: the verb backfill-blocked-by prints one line per changed file, exits 0, and prints nothing the second time", () => {
  const t = tree8();
  const run = () => {
    const p = Bun.spawnSync(["bun", join(import.meta.dir, "..", "scripts", "drift.ts"), "backfill-blocked-by", t.root], { cwd: t.root });
    return {
      code: p.exitCode,
      lines: p.stdout
        .toString()
        .replaceAll("\\", "/")
        .split(/\r?\n/)
        .filter((l) => l.trim() !== ""),
    };
  };
  const first = run();
  expect(first.code).toBe(0);
  expect(first.lines.length).toBe(CHANGED8.length);
  for (const c of CHANGED8) expect(first.lines.some((l) => l.includes(c))).toBe(true);
  const second = run();
  expect(second.code).toBe(0);
  expect(second.lines).toEqual([]);
});

// SPEC-01-8 backfill (review finding): a spec approved under the frozen V1 fingerprint keeps `Blocked by: none` in its hash, so the backfill must rewrite its content token.
const asV1 = (spec: string) => {
  const text = rd(spec);
  writeFileSync(spec, text.replace(/^Approval: content [^;]+/m, "Approval: content " + fingerprintV1(text)));
};
const approvalLine = (spec: string) =>
  rd(spec)
    .split("\n")
    .find((l) => l.startsWith("Approval: "))!;
const fails8 = (root: string) =>
  driftFails(root)
    .fails.map((f) => f.replaceAll("\\", "/"))
    .filter((f) => f.includes("SPEC-01-"));

// covers: backfill/LD-5
test("LD-5: a spec approved with the V1 fingerprint still passes the drift check after the backfill, with its content token rewritten", () => {
  const { root } = chain13();
  const { spec } = paths13(root);
  asV1(spec);
  expect(approvalLine(spec)).toContain("content " + fingerprintV1(rd(spec))); // fixture: a V1 record
  expect(fingerprintV1(rd(spec))).not.toBe(fingerprint(rd(spec))); // fixture: the two forms differ
  const before = approvalLine(spec);
  expect(fails8(root)).toEqual([]);
  backfillBlockedBy(root);
  expect(rd(spec)).toContain("Blocked by: none\n");
  expect(fails8(root)).toEqual([]);
  const after = approvalLine(spec);
  expect(after).toContain("content " + fingerprint(rd(spec)));
  expect(after.replace(/content [^;]+/, "")).toBe(before.replace(/content [^;]+/, "")); // only the content token changes: rows and parents as they were
});

// covers: backfill/LD-5
test("LD-5: with one spec approved now and one under V1, both pass after the backfill and the current one's record is not touched", () => {
  const { root } = chain13();
  const { spec } = paths13(root);
  const other = join(root, "docs/chain/specs/SPEC-01-2-b.md");
  writeFileSync(other, SPEC13.replace("SPEC-01-1", "SPEC-01-2"));
  approve(other, root, "2026-12-04");
  asV1(spec);
  const [currentBefore, v1Before] = [approvalLine(other), approvalLine(spec)];
  expect(fails8(root)).toEqual([]);
  backfillBlockedBy(root);
  expect(rd(other)).toContain("Blocked by: none\n");
  expect(rd(spec)).toContain("Blocked by: none\n");
  expect(fails8(root)).toEqual([]);
  expect(approvalLine(other)).toBe(currentBefore);
  expect(approvalLine(spec)).not.toBe(v1Before);
  expect(approvalLine(spec)).toContain("content " + fingerprint(rd(spec)));
});

const T9 = "# SPEC-9-1: A\n\nStatus: Approved (2026-11-22)\nRests on: none\nBlocked by: none\n\n## Summary\n\nOne run.\n\n## Build\nDo it.\n";
const OLD9 = "vq_d5K-WTxl0";

// covers: chain/FRD-15/EX-24
test("EX-24: a token taken with the Blocked by line inside still matches", () => {
  expect(fingerprint(T9)).toBe("7styvQHi01oz");
  expect(same(OLD9, T9)).toBe(true);
});

// covers: chain/FRD-15/EX-24
test("EX-24: the same old token does not match a changed body", () => {
  expect(same(OLD9, T9.replace("Do it", "Dont it"))).toBe(false);
});

// covers: chain/FRD-15/EX-24
// property: chain/FRD-15/EX-24
test("EX-24: the old token matches under random spacing, blank lines and CRLF", () => {
  let s = 20261122;
  const rnd = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
  const newlines = ["\n", "\n\n", "\r\n"];
  for (let n = 0; n < 100; n++) {
    const spaced = T9.replace("One run.", "One" + " ".repeat(1 + Math.floor(rnd() * 3)) + "run.");
    let text = "";
    for (const ch of spaced) text += ch === "\n" ? newlines[Math.floor(rnd() * newlines.length)] : ch;
    expect(same(OLD9, text)).toBe(true);
  }
});
