import { test, expect } from "bun:test";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative, sep } from "node:path";
import * as rc from "../scripts/review-doc.ts";
import { approve } from "../scripts/drift.ts";

const FRD = "docs/a/frd/FRD-01-x.md";
const RECORD = "docs/reviews/a/frd/FRD-01-x.json";
const NOTHING = "nothing changed since the last approval";
const FOR_APPROVE = "review-doc is for the documents approve takes";
const NO_MODEL = "reviewModel is not set in the project configuration";

type Note = { copy: string; files: string[]; texts: Record<string, string> };
type Stand = { reader: (copy: string, model: string) => Promise<{ text: string }>; seen: Note[]; calls: () => number };

const toPosix = (p: string) => p.split(sep).join("/");

function filesIn(dir: string, base = dir): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...filesIn(path, base));
    else out.push(toPosix(relative(base, path)));
  }
  return out;
}

function snapshot(copy: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const rel of filesIn(copy).sort()) out[rel] = readFileSync(join(copy, rel), "utf8");
  return out;
}

function projectSnapshot(root: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const rel of filesIn(root).sort()) {
    if (rel === ".git" || rel.startsWith(".git/")) continue;
    out[rel] = readFileSync(join(root, rel), "utf8");
  }
  return out;
}

function write(root: string, rel: string, text: string): void {
  const path = join(root, rel);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, text);
}

// PROJECT of the spec's Test cases: config, four approved documents and the draft FRD.
function makeProject(): string {
  const root = mkdtempSync(join(realpathSync.native(tmpdir()), "review-command-"));
  write(root, ".scriptorium/config.json", '{"format":5,"reviewModel":"m"}');
  write(root, "docs/PRODUCT.md", "# PRODUCT: x\n\nStatus: Approved (2026-12-20)\n");
  write(root, "docs/tp/TP.md", "# TP: x\n\nStatus: Approved (2026-12-20)\n");
  write(root, "docs/a/PRD.md", "# PRD: a\n\nStatus: Approved (2026-12-20)\n");
  write(root, "docs/a/tp/TP-01-x.md", "# TP-01: x\n\nStatus: Approved (2026-12-20)\n");
  write(root, FRD, "# FRD-01: x\n\nStatus: Draft\n\n## Rules\n\n| EX-3 | a |\n");
  return root;
}

function standIn(extra?: (copy: string) => void): Stand {
  const seen: Note[] = [];
  let calls = 0;
  const reader = async (copy: string, _model: string): Promise<{ text: string }> => {
    calls += 1;
    const texts = snapshot(copy);
    seen.push({ copy, files: Object.keys(texts), texts });
    if (extra) extra(copy);
    return { text: "RESULT: OK" };
  };
  return { reader, seen, calls: () => calls };
}

async function expectRefused(stand: Stand, root: string, doc: string, line: string): Promise<void> {
  const result = await rc.reviewCommand(join(root, doc), root, stand.reader);
  expect(result.code).toBe(1);
  expect(result.lines).toEqual([line]);
  expect(stand.calls()).toBe(0);
}

function git(root: string, ...args: string[]): void {
  execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.com", "-c", "commit.gpgsign=false", ...args], { cwd: root, stdio: "ignore" });
}

// Replace the Status and Approval lines of an approved text with Status: Draft and the extra header lines given.
function unapprove(text: string, header: string[] = []): string {
  const lines = text.split("\n");
  const i = lines.findIndex((l) => l.startsWith("Status:"));
  lines.splice(i, 2, "Status: Draft", ...header);
  return lines.join("\n");
}

// covers: chain/FRD-18/EX-5
test("EX-5: a configuration without reviewModel refuses the FRD and never calls the reader", async () => {
  const root = makeProject();
  try {
    write(root, ".scriptorium/config.json", '{"format":5}');
    const stand = standIn();
    await expectRefused(stand, root, FRD, NO_MODEL);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}, 120000);

// covers: chain/FRD-18/EX-6
test("EX-6: a request, a proposed ADR, a superseded UX, a file outside docs and a folder are refused; a draft note is reviewed", async () => {
  const root = makeProject();
  try {
    const stand = standIn();
    const refused: [string, string][] = [
      ["docs/requests/REQ-6-x.md", "# REQ-6: x\n\nStatus: Accepted\n"],
      ["docs/requests/REQ-7-x.md", "# REQ-7: x\n\nStatus: Draft\n"],
      ["docs/adr/ADR-001-x.md", "# ADR-001: x\n\n## Status\n\nProposed\n"],
      ["docs/a/ux/UX-01-x.md", "# UX-01: x\n\nStatus: Superseded by x.md (2026-12-20)\n"],
      ["README.md", "# x\n\nStatus: Draft\n"],
    ];
    for (const [rel, text] of refused) {
      write(root, rel, text);
      await expectRefused(stand, root, rel, FOR_APPROVE);
    }
    expect(existsSync(join(root, "docs/a/frd"))).toBe(true);
    await expectRefused(stand, root, "docs/a/frd", FOR_APPROVE);

    write(root, "docs/notes/n.md", "# n\n\nStatus: Draft\n");
    const result = await rc.reviewCommand(join(root, "docs/notes/n.md"), root, stand.reader);
    expect(result.code).toBe(0);
    expect(stand.seen.length).toBe(1);
    expect(stand.seen[0]!.texts[".review-doc/ask.md"]!.split("\n")[0]!).toContain("It rests on no other document.");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}, 120000);

// covers: chain/FRD-18/EX-7
test("EX-7: the copy holds the committed files, src/new.ts and ask.md, not .env or the record, and it is gone afterwards", async () => {
  const root = makeProject();
  try {
    write(root, ".gitignore", ".env\n");
    write(root, "src/a.ts", "export const a = 1;\n");
    write(root, "docs/café/n.md", "# n\n");
    git(root, "init");
    git(root, "add", "-A");
    git(root, "commit", "-m", "x");
    write(root, "src/new.ts", "export const n = 2;\n");
    write(root, ".env", "SECRET=1\n");
    write(root, RECORD, "old");
    const before = projectSnapshot(root);

    const stand = standIn((copy) => rmSync(join(copy, "src/a.ts"), { force: true }));
    const result = await rc.reviewCommand(join(root, FRD), root, stand.reader);
    expect(result.code).toBe(0);
    expect(stand.seen.length).toBe(1);
    const note = stand.seen[0]!;
    expect(note.files).toEqual([".gitignore", ".review-doc/ask.md", ".scriptorium/config.json", "docs/PRODUCT.md", "docs/a/PRD.md", "docs/a/frd/FRD-01-x.md", "docs/a/tp/TP-01-x.md", "docs/café/n.md", "docs/tp/TP.md", "src/a.ts", "src/new.ts"]);
    expect(existsSync(note.copy)).toBe(false);

    const after = projectSnapshot(root);
    expect(after[RECORD]).not.toBe("old");
    expect(after).toEqual({ ...before, [RECORD]: after[RECORD]! });
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}, 120000);

// covers: chain/FRD-18/EX-11
test("EX-11: an approved FRD is refused with nothing changed, even after Draft, no Approval line and a Links line", async () => {
  const root = makeProject();
  try {
    git(root, "init");
    const path = join(root, FRD);
    approve(path, root, "2026-12-20");
    git(root, "add", "-A");
    git(root, "commit", "-m", "approve");
    const stand = standIn();
    await expectRefused(stand, root, FRD, NOTHING);
    writeFileSync(path, unapprove(readFileSync(path, "utf8"), ["Links: y"]));
    await expectRefused(stand, root, FRD, NOTHING);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}, 120000);

function askLine(stand: Stand): string {
  return stand.seen[0]!.texts[".review-doc/ask.md"]!.split("\n")[0]!;
}

function restsOn(ask: string): string {
  const start = ask.indexOf("It rests on ") + "It rests on ".length;
  const end = ask.indexOf(". The files");
  return ask.slice(start, end);
}

// covers: chain/FRD-18/EX-9
test("EX-9: an FRD approved, committed and set to Draft with one row changed is judged against .review-doc/approved.md", async () => {
  const root = makeProject();
  try {
    git(root, "init");
    const path = join(root, FRD);
    approve(path, root, "2026-12-20");
    const approved = readFileSync(path, "utf8");
    git(root, "add", "-A");
    git(root, "commit", "-m", "approve");
    writeFileSync(path, unapprove(approved.replace("| EX-3 | a |", "| EX-3 | b |")));

    const stand = standIn();
    const result = await rc.reviewCommand(path, root, stand.reader);
    expect(result.code).toBe(0);
    expect(stand.seen.length).toBe(1);
    const texts = stand.seen[0]!.texts;
    expect(texts[".review-doc/approved.md"]).toBe(approved);
    const ask2 = texts[".review-doc/ask.md"]!.split("\n")[1]!;
    expect(ask2.startsWith("The last approved version of this document is in .review-doc/approved.md. Judge only what differs from it")).toBe(true);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}, 120000);

// covers: chain/FRD-18/EX-10
test("EX-10: an FRD approved without a repository and edited is reviewed as a whole document", async () => {
  const root = makeProject();
  try {
    const path = join(root, FRD);
    approve(path, root, "2026-12-20");
    writeFileSync(path, readFileSync(path, "utf8") + "More.\n");
    const stand = standIn();
    const result = await rc.reviewCommand(path, root, stand.reader);
    expect(result.code).toBe(0);
    expect(stand.seen.length).toBe(1);
    const note = stand.seen[0]!;
    expect(note.files).not.toContain(".review-doc/approved.md");
    expect(note.texts[".review-doc/ask.md"]).not.toContain("approved.md");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}, 120000);

// covers: chain/FRD-18/EX-7
test("EX-7: ask.md names the documents each draft rests on", async () => {
  const cases: { doc: string; text?: string; expected: string }[] = [
    { doc: FRD, expected: "docs/a/PRD.md" },
    { doc: "docs/a/tp/TP-02-y.md", text: "# TP-02: y\n\nStatus: Draft\nRests on: ../frd/FRD-09-no.md\n", expected: "docs/tp/TP.md" },
    {
      doc: "docs/a/specs/SPEC-01-1-x.md",
      text: "# SPEC-01-1: x\n\nStatus: Draft\nRests on: ../tp/TP-01-x.md\n\n## Rows\nQuoted from: ../frd/FRD-01-x.md\n",
      expected: "docs/a/tp/TP-01-x.md, docs/a/frd/FRD-01-x.md",
    },
    {
      doc: "docs/a/specs/SPEC-01-1-x.md",
      text: "# SPEC-01-1: x\n\nStatus: Draft\nRests on: ../frd/FRD-01-x.md\n\n## Rows\nQuoted from: ../frd/FRD-01-x.md\n",
      expected: "docs/a/frd/FRD-01-x.md",
    },
    {
      doc: "docs/a/specs/SPEC-01-1-x.md",
      text: "# SPEC-01-1: x\n\nStatus: Draft\nRests on: ../tp/TP-01-x.md\n\n## The rows\nQuoted from: ../frd/FRD-01-x.md\n",
      expected: "docs/a/tp/TP-01-x.md, docs/a/frd/FRD-01-x.md",
    },
    { doc: "docs/a/specs/SPEC-01-old.md", text: "# SPEC-01: old\n\nStatus: Draft\n", expected: "docs/a/frd/FRD-01-x.md, docs/a/tp/TP-01-x.md" },
  ];
  for (const c of cases) {
    const root = makeProject();
    try {
      write(root, ".scriptorium/config.json", '{"format":1,"reviewModel":"m"}');
      if (c.text !== undefined) write(root, c.doc, c.text);
      const stand = standIn();
      const result = await rc.reviewCommand(join(root, c.doc), root, stand.reader);
      expect(result.code).toBe(0);
      expect(stand.seen.length).toBe(1);
      expect(restsOn(askLine(stand))).toBe(c.expected);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  }

  const root = makeProject();
  try {
    write(root, ".scriptorium/config.json", '{"format":1,"reviewModel":"m"}');
    write(root, "docs/a/specs/SPEC-05-1-x.md", "# SPEC-05: x\n\nStatus: Draft\n");
    const stand = standIn();
    const result = await rc.reviewCommand(join(root, "docs/a/specs/SPEC-05-1-x.md"), root, stand.reader);
    expect(result.code).toBe(0);
    expect(stand.seen.length).toBe(1);
    expect(askLine(stand)).toContain("It rests on no other document.");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}, 120000);

// covers: chain/FRD-18/EX-7
test("EX-7: a path in another case and a working folder under docs still name the document and write the record", async () => {
  const root = makeProject();
  try {
    const odd = join(root, "DOCS/A/FRD/frd-01-X.md");
    if (existsSync(odd)) {
      const stand = standIn();
      const result = await rc.reviewCommand(odd, root, stand.reader);
      expect(result.code).toBe(0);
      expect(stand.seen.length).toBe(1);
      const ask = askLine(stand);
      expect(ask.startsWith("You did not write docs/a/frd/FRD-01-x.md. ")).toBe(true);
      expect(ask).toContain("docs/a/PRD.md");
      // the names in the folder, since existsSync takes a name in another case for the same
      expect(filesIn(join(root, "docs/reviews"))).toEqual(["a/frd/FRD-01-x.json"]);

      write(root, "docs/a/specs/SPEC-01-1-x.md", "# SPEC-01-1: x\n\nStatus: Draft\nRests on: ../FRD/frd-01-X.md\nStays green: x\n\n## Rows\nQuoted from: ../frd/FRD-01-x.md\n");
      const other = standIn();
      await rc.reviewCommand(join(root, "docs/a/specs/SPEC-01-1-x.md"), root, other.reader);
      expect(restsOn(askLine(other))).toBe("docs/a/frd/FRD-01-x.md");
    }

    const oldCwd = process.cwd();
    try {
      process.chdir(join(root, "docs"));
      const stand = standIn();
      const result = await rc.reviewCommand("a/frd/FRD-01-x.md", "..", stand.reader);
      expect(result.code).toBe(0);
      expect(stand.seen.length).toBe(1);
      expect(askLine(stand).startsWith("You did not write docs/a/frd/FRD-01-x.md. ")).toBe(true);
    } finally {
      process.chdir(oldCwd);
    }
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}, 120000);

// covers: chain/FRD-18/EX-5
// covers: chain/FRD-18/EX-6
// covers: chain/FRD-18/EX-11
test("the refusals come in the order of the spec, all of them before git lists the files", async () => {
  const root = makeProject();
  try {
    write(root, ".scriptorium/config.json", '{"format":5}');
    write(root, "docs/requests/REQ-6-x.md", "# REQ-6: x\n\nStatus: Accepted\n");
    approve(join(root, FRD), root, "2026-12-20");
    write(root, "docs/a/tp/TP-02-y.md", "# TP-02: y\n\nStatus: Draft\n");
    write(root, ".git", "gitdir: nowhere\n"); // listing the files would fail with git's message
    const stand = standIn();
    await expectRefused(stand, root, "docs/requests/REQ-6-x.md", FOR_APPROVE);
    await expectRefused(stand, root, FRD, NOTHING);
    await expectRefused(stand, root, "docs/a/tp/TP-02-y.md", NO_MODEL);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}, 120000);

// covers: chain/FRD-18/EX-7
test("EX-7: when git fails the command exits 1 with git's message, no reader and no record folder", async () => {
  const root = makeProject();
  try {
    write(root, ".git", "gitdir: nowhere\n");
    const stand = standIn();
    const result = await rc.reviewCommand(join(root, FRD), root, stand.reader);
    expect(result.code).toBe(1);
    expect(result.lines.length).toBe(1);
    expect(result.lines[0]!.startsWith("fatal:")).toBe(true);
    expect(stand.calls()).toBe(0);
    expect(existsSync(join(root, "docs/reviews"))).toBe(false);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}, 120000);
