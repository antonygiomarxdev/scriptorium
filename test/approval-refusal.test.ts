import { test, expect } from "bun:test";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import * as rc from "../scripts/review-doc.ts";
import { approve, fingerprint } from "../scripts/drift.ts";
import { reviewed } from "./reviewed.ts";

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

function more(root: string, rel: string): void {
  write(root, rel, read(root, rel) + "More.\n");
}

function makeProject(): string {
  const root = mkdtempSync(join(realpathSync.native(tmpdir()), "approval-refusal-"));
  write(root, ".scriptorium/config.json", '{"format":5,"reviewModel":"m"}');
  for (const rel of ["docs/PRODUCT.md", "docs/tp/TP.md", PRD, TP, FRD]) write(root, rel, T(OK));
  return root;
}

function ask(root: string, doc: string): Promise<string | undefined> {
  return rc.approvalRefusal(join(root, doc), root, read(root, doc));
}

function spec(command = "`exit 1`", rests = "../tp/TP-01-x.md"): string {
  return "# S\n\nStatus: Draft\nRests on: " + rests + "\n\n## Done when\n\n" + command + "\n";
}

function git(root: string, ...args: string[]): void {
  execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.com", "-c", "commit.gpgsign=false", ...args], { cwd: root, stdio: "ignore" });
}

// covers: chain/FRD-18/EX-16
test("EX-16: a draft PRD whose review matches it passes until its body changes or the record is broken", async () => {
  const root = makeProject();
  try {
    write(root, PRD, T("Draft") + "Last change: 2026-12-20, x\n");
    expect(await ask(root, PRD)).toBe(NO);
    reviewed(root, PRD);
    write(root, PRD, T("Draft") + "Last change: 2026-12-21, y\n");
    expect(await ask(root, PRD)).toBeUndefined();
    more(root, PRD);
    expect(await ask(root, PRD)).toBe(NO);
    reviewed(root, PRD);
    expect(await ask(root, PRD)).toBeUndefined();
    write(root, "docs/reviews/a/PRD.json", "{");
    expect(await ask(root, PRD)).toBe(NO);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}, 120000);

// covers: chain/FRD-18/EX-18
test("EX-18: a review that lists gaps refuses with the count, and a stale record is no review", async () => {
  const root = makeProject();
  try {
    write(root, PRD, T("Draft"));
    reviewed(root, PRD, 1);
    expect(await ask(root, PRD)).toBe("the last review lists 1 gap: close it and run review-doc again");
    reviewed(root, PRD, 2);
    expect(await ask(root, PRD)).toBe("the last review lists 2 gaps: close them and run review-doc again");
    more(root, PRD);
    expect(await ask(root, PRD)).toBe(NO);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}, 120000);

// covers: chain/FRD-18/EX-19
test("EX-19: an FRD approved before the feature passes until edited without a committed approval", async () => {
  const root = makeProject();
  try {
    approve(join(root, PRD), root, "2026-12-20");
    approve(join(root, FRD), root, "2026-12-20");
    const approved = read(root, FRD);
    more(root, PRD);
    approve(join(root, PRD), root, "2026-12-20");
    expect(await ask(root, FRD)).toBeUndefined();

    reviewed(root, FRD, 1);
    expect(await ask(root, FRD)).toBeUndefined();
    rmSync(join(root, "docs/reviews/a/frd/FRD-01-x.json"));

    more(root, FRD);
    expect(await ask(root, FRD)).toBe(NO);

    write(root, FRD, T("Draft"));
    expect(await ask(root, FRD)).toBe(NO);

    git(root, "init");
    write(root, FRD, approved);
    git(root, "add", "-A");
    git(root, "commit", "-m", "approve");
    write(root, FRD, T("Draft"));
    expect(await ask(root, FRD)).toBeUndefined();

    const second = makeProject();
    try {
      expect(await ask(second, FRD)).toBe(NO);
    } finally {
      rmSync(second, { recursive: true, force: true });
    }
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}, 120000);

// covers: chain/FRD-18/EX-20
test("EX-20: a reviewed spec resting on CHECKS passes while it exists, and an approved PRD needs no Approval line", async () => {
  const root = makeProject();
  try {
    write(root, SPEC, spec("`exit 1`", "../../CHECKS.md"));
    write(root, "docs/CHECKS.md", "# C\n");
    reviewed(root, SPEC);
    expect(await ask(root, SPEC)).toBeUndefined();
    rmSync(join(root, "docs/CHECKS.md"));
    expect(await ask(root, SPEC)).toBe("the document it rests on does not exist: docs/CHECKS.md");

    write(root, FRD, T("Draft"));
    reviewed(root, FRD);
    expect(await ask(root, FRD)).toBeUndefined();

    const quotedSpec = (quoted: string) => "# S\n\nStatus: Draft\nRests on: ../tp/TP-01-x.md\n\n## Rows\n\nQuoted from: " + quoted + "\n\n## Done when\n\n`exit 1`\n";

    write(root, "docs/DECISIONS.md", "# D\n");
    write(root, SPEC, quotedSpec("../../DECISIONS.md"));
    reviewed(root, SPEC);
    expect(await ask(root, SPEC)).toBeUndefined();

    write(root, "docs/GLOSSARY.md", "# D\n");
    write(root, SPEC, quotedSpec("../../GLOSSARY.md"));
    reviewed(root, SPEC);
    expect(await ask(root, SPEC)).toBeUndefined();

    write(root, "docs/decisions/2026-12.md", "# D\n");
    write(root, SPEC, quotedSpec("../../decisions/2026-12.md"));
    reviewed(root, SPEC);
    expect(await ask(root, SPEC)).toBeUndefined();

    write(root, "docs/decisions/n.md", "# D\n");
    write(root, SPEC, quotedSpec("../../decisions/n.md"));
    reviewed(root, SPEC);
    expect(await ask(root, SPEC)).toBe("docs/decisions/n.md has no valid Status line: write Status: Draft, then approve it first");
    write(root, "docs/a/decisions/2026-12.md", "# D\n"); // a month only counts right in docs/decisions/
    write(root, SPEC, quotedSpec("../decisions/2026-12.md"));
    reviewed(root, SPEC);
    expect(await ask(root, SPEC)).toBe("docs/a/decisions/2026-12.md has no valid Status line: write Status: Draft, then approve it first");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}, 120000);

// covers: chain/FRD-18/EX-21
test("EX-21: a draft FRD refuses when its PRD is a draft, missing, superseded or malformed", async () => {
  const root = makeProject();
  try {
    write(root, FRD, T("Draft"));
    reviewed(root, FRD);

    write(root, PRD, T("Draft"));
    expect(await ask(root, FRD)).toBe("docs/a/PRD.md is Draft: approve it first");

    rmSync(join(root, PRD));
    expect(await ask(root, FRD)).toBe("the document it rests on does not exist: docs/a/PRD.md");

    write(root, PRD, T("Superseded by ../b/PRD.md (2026-12-20)"));
    expect(await ask(root, FRD)).toBe("docs/a/PRD.md is superseded by docs/b/PRD.md: rest on the replacement");

    write(root, PRD, T("Approved"));
    expect(await ask(root, FRD)).toBe("docs/a/PRD.md has no valid Status line: write Status: Draft, then approve it first");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}, 120000);

// covers: chain/FRD-18/EX-22
test("EX-22: a reviewed draft FRD refuses once its approved PRD changes", async () => {
  const root = makeProject();
  try {
    write(root, FRD, T("Draft"));
    reviewed(root, FRD);
    approve(join(root, "docs/PRODUCT.md"), root, "2026-12-20");
    approve(join(root, PRD), root, "2026-12-20");

    more(root, "docs/PRODUCT.md");
    expect(await ask(root, FRD)).toBeUndefined();

    more(root, PRD);
    expect(await ask(root, FRD)).toBe("docs/a/PRD.md changed since its approval: approve it again first");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}, 120000);

// covers: chain/FRD-18/EX-21
test("EX-21: a SPEC refuses when the request, ADR or quoted note it rests on does not allow it", async () => {
  const root = makeProject();
  try {
    write(root, SPEC, spec("`exit 1`", "../../requests/REQ-6-x.md"));
    reviewed(root, SPEC);
    write(root, "docs/requests/REQ-6-x.md", "# R\n\nStatus: Accepted\n");
    expect(await ask(root, SPEC)).toBeUndefined();
    write(root, "docs/requests/REQ-6-x.md", "# R\n\nStatus: Open\n");
    expect(await ask(root, SPEC)).toBe("REQ-6 is Open, not accepted: a document resting on a request needs it accepted");

    write(root, SPEC, spec("`exit 1`", "../../adr/ADR-001-x.md"));
    reviewed(root, SPEC);
    const adr = (word: string) => "# A\n\n## Status\n\n" + word + "\n";
    write(root, "docs/adr/ADR-001-x.md", adr("Accepted"));
    expect(await ask(root, SPEC)).toBeUndefined();
    write(root, "docs/adr/ADR-001-x.md", adr("Proposed"));
    expect(await ask(root, SPEC)).toBe("docs/adr/ADR-001-x.md is not accepted: the owner accepts it under its Status heading first");
    write(root, "docs/adr/ADR-001-x.md", adr("Superseded"));
    expect(await ask(root, SPEC)).toBe("docs/adr/ADR-001-x.md is Superseded: rest on another document");
    write(root, "docs/adr/ADR-001-x.md", adr("Rejected"));
    expect(await ask(root, SPEC)).toBe("docs/adr/ADR-001-x.md is Rejected: rest on another document");
    write(root, ".scriptorium/config.json", '{"format":5,"reviewModel":"m","legacyAdrsThrough":1}');
    expect(await ask(root, SPEC)).toBeUndefined();
    write(root, ".scriptorium/config.json", '{"format":5,"reviewModel":"m"}');

    write(root, SPEC, "# S\n\nStatus: Draft\nRests on: ../tp/TP-01-x.md\n\n## Rows\n\nQuoted from: ../../notes/n.md\n\n## Done when\n\n`exit 1`\n");
    reviewed(root, SPEC);
    write(root, "docs/notes/n.md", T(OK));
    expect(await ask(root, SPEC)).toBeUndefined();
    write(root, "docs/notes/n.md", "# N\n");
    expect(await ask(root, SPEC)).toBe("docs/notes/n.md has no valid Status line: write Status: Draft, then approve it first");
    write(root, "docs/notes/n.md", "# T\n\nStatus: Approved (2026-12-20)\nApproval: content AAAAAAAAAAAA\n\n## Summary\n\ns\n");
    expect(await ask(root, SPEC)).toBe("docs/notes/n.md changed since its approval: approve it again first");
    const note = (token: string) => "# T\n\nStatus: Approved (2026-12-20)\nApproval: content " + token + "\n\n## Summary\n\ns\n";
    write(root, "docs/notes/n.md", note(fingerprint(note("X"))));
    expect(await ask(root, SPEC)).toBeUndefined();

    write(root, SPEC, spec("`exit 1`", "../tp"));
    reviewed(root, SPEC);
    expect(await ask(root, SPEC)).toBe("the document it rests on does not exist: docs/a/tp");
    write(root, SPEC, "# S\n\nStatus: Draft\nRests on: ../tp/TP-01-x.md\n\n## Rows\n\nQuoted from: ../frd\n\n## Done when\n\n`exit 1`\n");
    reviewed(root, SPEC);
    expect(await ask(root, SPEC)).toBe("the document it rests on does not exist: docs/a/frd");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}, 120000);

// covers: chain/FRD-18/EX-31
test("EX-31: a draft FRD or TP refuses at format 5 and at format 1, and an unmatched spec number passes", async () => {
  const root = makeProject();
  try {
    write(root, "docs/pickups/PRD.md", T(OK));
    write(root, "docs/pickups/frd/FRD-01-book-a-slot.md", T("Draft"));
    write(root, "docs/pickups/frd/FRD-02-cancel-a-booking.md", T(OK));
    write(root, "docs/pickups/tp/TP-01-book-a-slot.md", T(OK));
    write(root, "docs/pickups/tp/TP-02-cancel-a-booking.md", T("Draft"));
    const first = "docs/pickups/specs/SPEC-01-1-x.md";
    write(root, first, "# S\n\nStatus: Draft\nRests on: ../tp/TP-01-book-a-slot.md\n\n## Rows\n\nQuoted from: ../frd/FRD-01-book-a-slot.md\n\n## Done when\n\n`exit 1`\n");
    reviewed(root, first);
    expect(await ask(root, first)).toBe("docs/pickups/frd/FRD-01-book-a-slot.md is Draft: approve it first");

    write(root, ".scriptorium/config.json", '{"format":1}');
    const one = "docs/pickups/specs/SPEC-01-book-a-slot.md";
    write(root, one, T("Draft"));
    reviewed(root, one);
    expect(await ask(root, one)).toBe("docs/pickups/frd/FRD-01-book-a-slot.md is Draft: approve it first");

    const two = "docs/pickups/specs/SPEC-02-cancel-a-booking.md";
    write(root, two, T("Draft"));
    reviewed(root, two);
    expect(await ask(root, two)).toBe("docs/pickups/tp/TP-02-cancel-a-booking.md is Draft: approve it first");

    const seven = "docs/pickups/specs/SPEC-07-x.md";
    write(root, seven, T("Draft"));
    reviewed(root, seven);
    expect(await ask(root, seven)).toBeUndefined();
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}, 120000);

// covers: chain/FRD-18/EX-21
test("EX-21: an FRD is checked before the TP and the root TP before the reviewed spec", async () => {
  const root = makeProject();
  try {
    write(root, TP, T("Draft"));
    reviewed(root, TP);
    write(root, FRD, T("Draft"));
    write(root, "docs/tp/TP.md", T("Draft"));
    expect(await ask(root, TP)).toBe("docs/a/frd/FRD-01-x.md is Draft: approve it first");

    write(root, FRD, T(OK));
    expect(await ask(root, TP)).toBe("docs/tp/TP.md is Draft: approve it first");

    write(root, SPEC, spec("`exit 0`"));
    expect(await ask(root, SPEC)).toBe(NO);
    reviewed(root, SPEC);
    expect(await ask(root, SPEC)).toBe("docs/a/tp/TP-01-x.md is Draft: approve it first");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}, 120000);

// covers: chain/FRD-18/EX-25
test("EX-25: a spec whose done command already passes refuses, with one command only", async () => {
  const root = makeProject();
  try {
    write(root, SPEC, spec("`bun a.test.ts`"));
    reviewed(root, SPEC);
    write(root, "a.test.ts", "process.exitCode = 1;\n");
    expect(await ask(root, SPEC)).toBeUndefined();
    write(root, "a.test.ts", "process.exitCode = 0;\n");
    expect(await ask(root, SPEC)).toBe("the done command already passes: bun a.test.ts");

    write(root, SPEC, spec("`exit 1` `exit 0`"));
    reviewed(root, SPEC);
    expect(await ask(root, SPEC)).toBe("Done when must hold exactly one backticked command");

    write(root, SPEC, "# S\n\nStatus: Draft\nRests on: ../tp/TP-01-x.md\nStays green: r\n\n## Done when\n\n`exit 0`\n");
    reviewed(root, SPEC);
    expect(await ask(root, SPEC)).toBeUndefined();
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}, 120000);

// covers: chain/FRD-18/EX-27
test("EX-27: an approved spec set to Draft with its rows tagged passes without running its command", async () => {
  const root = makeProject();
  try {
    write(root, FRD, T(OK) + "\n## Rules\n\n| EX-3 | a |\n| DT-1 | b |\n");
    write(root, SPEC, "# S\n\nStatus: Draft\nRests on: ../tp/TP-01-x.md\n\n## Rows\n\nQuoted from: ../frd/FRD-01-x.md\n\n" + "| EX-3 | a |\n| DT-1 | b |\n\n## Done when\n\n`bun ran.ts`\n");
    write(root, "ran.ts", 'await Bun.write("ran.txt", "x");\n');
    write(root, "src/book.test.ts", "// " + "cov" + "ers: a/FRD-01/EX-3\n" + "// " + "cov" + "ers: a/FRD-01/DT-1\n");
    approve(join(root, SPEC), root, "2026-12-20");
    git(root, "init");
    git(root, "add", "-A");
    git(root, "commit", "-m", "approve");
    const approved = read(root, SPEC);
    const lines = approved.split("\n");
    const i = lines.findIndex((line) => line.startsWith("Status:"));
    lines.splice(i, 2, "Status: Draft");
    write(root, SPEC, lines.join("\n") + "More.\n");
    reviewed(root, SPEC);
    expect(await ask(root, SPEC)).toBeUndefined();
    expect(existsSync(join(root, "ran.txt"))).toBe(false);

    write(root, "src/book.test.ts", "// " + "cov" + "ers: a/FRD-01/EX-3\n");
    expect(await ask(root, SPEC)).toBe("the done command already passes: bun ran.ts");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}, 120000);

// covers: chain/FRD-18/EX-21
test("EX-21: a path with an accent or another case refuses by its spelling on disk", async () => {
  const root = makeProject();
  try {
    write(root, "docs/café/PRD.md", T("Draft"));
    write(root, "docs/café/frd/FRD-01-x.md", T("Draft"));
    reviewed(root, "docs/café/frd/FRD-01-x.md");
    expect(await ask(root, "docs/café/frd/FRD-01-x.md")).toBe("docs/café/PRD.md is Draft: approve it first");

    if (existsSync(join(root, "DOCS/A/FRD/frd-01-X.md"))) {
      write(root, FRD, T("Draft"));
      write(root, PRD, T("Draft"));
      reviewed(root, FRD);
      expect(await ask(root, "DOCS/A/FRD/frd-01-X.md")).toBe("docs/a/PRD.md is Draft: approve it first");

      write(root, SPEC, spec("`exit 1`", "../FRD/frd-01-X.md"));
      reviewed(root, SPEC);
      expect(await ask(root, SPEC)).toBe("docs/a/frd/FRD-01-x.md is Draft: approve it first");
    }
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}, 120000);
