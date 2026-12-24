import { test, expect, setSystemTime } from "bun:test";
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, symlinkSync, rmSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import * as history from "../scripts/history.ts";
import * as testfiles from "../scripts/testfiles.ts";
import * as drift from "../scripts/drift.ts";

const GIT = ["-c", "user.name=t", "-c", "user.email=t@example.com", "-c", "commit.gpgsign=false", "-c", "protocol.file.allow=always"];
const LINES = Array.from({ length: 30 }, (_, i) => `Line ${i} of the document.`).join("\n") + "\n";
const DRAFT = "# FRD-01: x\n\nStatus: Draft\n\n## Summary\n\n" + LINES;
const DOC = "docs/a/frd/FRD-01-x.md";
const approvedOf = (draft: string) => draft.replace("Status: Draft", "Status: Approved (2026-12-20)\nApproval: content " + drift.fingerprint(draft) + "; rests on ../PRD.md AAAAAAAAAAAA");
const APPROVED = approvedOf(DRAFT);

function tempDir(): string {
  return mkdtempSync(join(tmpdir(), "last-approved-"));
}

function writeAt(root: string, rel: string, text: string): string {
  const p = join(root, rel);
  mkdirSync(dirname(p), { recursive: true });
  writeFileSync(p, text);
  return p;
}

function repo() {
  const dir = tempDir();
  const g = (...a: string[]) => execFileSync("git", [...GIT, ...a], { cwd: dir, encoding: "utf8" });
  g("init", "-q");
  const commit = (msg: string) => {
    g("add", "-A");
    g("commit", "-q", "-m", msg);
  };
  const write = (rel: string, text: string) => writeAt(dir, rel, text);
  const path = (rel: string) => join(dir, rel);
  return { dir, g, commit, write, path };
}

// covers: chain/TP-18/B-2
test("case 1: lastApproved reads the file with no repository, whatever its Status says, and rejects an edited body", () => {
  const dir = tempDir();
  const doc = writeAt(dir, DOC, APPROVED);
  expect(history.lastApproved(doc)).toBe(APPROVED);

  const drafted = APPROVED.replace("Status: Approved (2026-12-20)", "Status: Draft");
  writeFileSync(doc, drafted);
  expect(history.lastApproved(doc)).toBe(drafted);

  const crlf = drafted.replace(/\n/g, "\r\n");
  writeFileSync(doc, crlf);
  expect(history.lastApproved(doc)).toBe(crlf);

  writeFileSync(doc, APPROVED + "More.\n");
  expect(history.lastApproved(doc)).toBeUndefined();
});

// covers: chain/TP-18/B-2
test("case 2: lastApproved finds the Approved commit across edits, deletion, rewrite and rename", () => {
  const r = repo();
  const doc = r.path(DOC);
  r.write(DOC, DRAFT);
  r.commit("draft");
  r.write(DOC, APPROVED);
  r.commit("approved");
  r.write(DOC, APPROVED + "More.\n");
  r.commit("approved plus more");
  r.write(DOC, DRAFT + "Extra.\n");
  expect(history.lastApproved(doc)).toBe(APPROVED);
  r.commit("draft with one more line");
  expect(history.lastApproved(doc)).toBe(APPROVED);

  rmSync(doc);
  r.commit("delete");
  r.write(DOC, DRAFT);
  r.commit("another draft");
  expect(history.lastApproved(doc)).toBe(APPROVED);

  r.g("mv", DOC, "docs/a/frd/FRD-01-y.md");
  r.commit("rename");
  const renamed = r.path("docs/a/frd/FRD-01-y.md");
  expect(history.lastApproved(renamed)).toBe(APPROVED);
});

// covers: chain/TP-18/B-2
test("case 2: lastApproved finds an approval made while resolving a merge, and commits without a flag does not list the merge", () => {
  const r = repo();
  const doc = r.path(DOC);
  r.write(DOC, DRAFT);
  r.commit("draft");
  const main = r.g("branch", "--show-current").trim();
  r.g("checkout", "-q", "-b", "side");
  r.write(DOC, DRAFT.replace("Line 5 of the document.", "Five."));
  r.commit("side edit");
  r.g("checkout", "-q", main);
  r.write(DOC, DRAFT.replace("Line 5 of the document.", "5."));
  r.commit("main edit");
  try {
    r.g("merge", "side");
  } catch {}
  r.write(DOC, APPROVED);
  r.g("add", "-A");
  r.g("commit", "-q", "-m", "merge resolution");
  r.write(DOC, APPROVED + "Added.\n");
  r.commit("add a line");
  expect(history.lastApproved(doc)).toBe(APPROVED);
  expect(history.commits(doc).map((c) => c.subject)).not.toContain("merge resolution");
});

// covers: chain/TP-18/B-2
test("case 3: a copy of an approved document is marked copied and has no approved version", () => {
  const r = repo();
  r.write(DOC, APPROVED);
  r.commit("approved");
  const copyRel = "docs/a/frd/FRD-02-z.md";
  const copy = r.path(copyRel);
  const copiedText = APPROVED.replace("Line 3 of the document.", "Changed.").replace("Line 4 of the document.", "Changed.");
  r.write(copyRel, copiedText);
  r.commit("copy");
  r.write(copyRel, copiedText + "Added.\n");
  r.commit("add a line");
  const cs = history.commits(copy);
  expect(cs.map((c) => c.copied)).toEqual([false, true, false]);
  expect(history.lastApproved(copy)).toBeUndefined();
});

// covers: chain/TP-18/B-2
test("case 4: history and projectFiles work for a document in a folder with an accent", () => {
  const r = repo();
  const rel = "docs/café/frd/FRD-01-x.md";
  const doc = r.path(rel);
  r.write(rel, APPROVED);
  r.commit("approved");
  r.write(rel, APPROVED + "More.\n");
  const cs = history.commits(doc);
  expect(cs).toHaveLength(1);
  expect(cs[0].path).toBe(rel);
  expect(history.lastApproved(doc)).toBe(APPROVED);
  const lines = history.history(doc);
  expect(lines.length).toBeGreaterThan(1);
  expect(lines[1].startsWith("approved at ")).toBe(true);
  expect(testfiles.projectFiles(r.dir)).toEqual([rel]);
});

// covers: chain/TP-18/B-2
test("case 5: a document over 1 MiB is read from git", () => {
  const r = repo();
  const doc = r.path(DOC);
  const draft = "# FRD-01: x\n\nStatus: Draft\n\n## Summary\n\n" + LINES + "0123456789abcde\n".repeat(75000);
  const approved = approvedOf(draft);
  r.write(DOC, approved);
  r.commit("approved");
  r.write(DOC, approved + "More.\n");
  const got = history.lastApproved(doc);
  expect(got?.length).toBe(approved.length);
  expect(got).toBe(approved);
  const lines = history.history(doc);
  expect(lines.length).toBeGreaterThan(1);
  expect(lines[1].startsWith("approved at ")).toBe(true);
}, 120000);

// covers: chain/TP-18/B-2
test("case 6: projectFiles lists tracked and untracked files and skips ignored ones and another repository", () => {
  const r = repo();
  r.write(".gitignore", "out/\n.env\n");
  r.write("src/gone.ts", "export const gone = 1;\n");
  r.commit("initial");
  rmSync(r.path("src/gone.ts"));
  r.write("src/new.ts", "export const fresh = 1;\n");
  r.write(".env", "SECRET=1\n");
  r.write("out/a.ts", "export const out = 1;\n");
  r.write("app/x.ts", "export const x = 1;\n");
  execFileSync("git", [...GIT, "init", "-q"], { cwd: r.path("app"), encoding: "utf8" });
  expect(testfiles.projectFiles(r.dir)).toEqual([".gitignore", "src/gone.ts", "src/new.ts"]);
  expect(testfiles.projectFiles(r.path("src"))).toEqual(["gone.ts", "new.ts"]);
});

// covers: chain/TP-18/B-2
test("case 7: without a repository projectFiles lists every file below the root, follows no link and skips another repository's ignored files", () => {
  const dir = tempDir();
  writeAt(dir, "a.ts", "export const a = 1;\n");
  writeAt(dir, "node_modules/p/b.js", "module.exports = 1;\n");
  writeAt(dir, "big.txt", "x".repeat(1100000));
  const other = tempDir();
  writeFileSync(join(other, "s.txt"), "s\n");
  symlinkSync(other, join(dir, "link"), "junction");
  writeAt(dir, "app/.gitignore", ".env\n");
  writeAt(dir, "app/.env", "SECRET=1\n");
  execFileSync("git", [...GIT, "init", "-q"], { cwd: join(dir, "app"), encoding: "utf8" });
  expect(testfiles.projectFiles(dir)).toEqual(["a.ts", "app/.gitignore", "big.txt", "node_modules/p/b.js"]);
  writeFileSync(join(dir, ".git"), "gitdir: nowhere\n");
  expect(() => testfiles.projectFiles(dir)).toThrow(/fatal:/);
}, 120000);

// covers: chain/TP-18/B-2
test("case 8: projectFiles lists the files of a submodule and not its untracked ones", () => {
  const second = repo();
  second.write("lib.ts", "export const lib = 1;\n");
  second.commit("lib");
  const r = repo();
  r.write("README.md", "x\n");
  r.commit("initial");
  r.g("submodule", "add", second.dir, "mod");
  r.commit("add submodule");
  r.write("mod/untracked.ts", "export const u = 1;\n");
  const list = testfiles.projectFiles(r.dir);
  expect(list).toContain("mod/lib.ts");
  expect(list).not.toContain("mod/untracked.ts");
});

// covers: chain/TP-18/B-2
test("case 9: a list of files over 1 MiB is read from git", () => {
  const r = repo();
  r.write(".gitignore", "out/\n");
  r.write("test/a.test.ts", 'test("a", () => {});\n');
  r.write("out/test/b.test.ts", 'test("b", () => {});\n');
  r.g("add", "-A");
  const input = Array.from({ length: 9000 }, (_, i) => `100644 e69de29bb2d1d6434b8b29ae775ad8c2e48c5391\tgen/${String(i).padStart(5, "0")}${"x".repeat(120)}.txt\n`).join("");
  execFileSync("git", [...GIT, "update-index", "--index-info"], { cwd: r.dir, encoding: "utf8", input });
  const files = testfiles.projectFiles(r.dir);
  expect(files).toHaveLength(9002);
  const tests = testfiles.testFiles(r.dir);
  expect(tests).toHaveLength(1);
  expect(tests[0].endsWith("test/a.test.ts")).toBe(true);
}, 120000);

// covers: chain/TP-18/B-2
test("case 10: today is the day of the clock and STATUS matches only a header status line", () => {
  try {
    setSystemTime(new Date("2026-12-24T12:00:00Z"));
    expect(drift.today()).toBe("2026-12-24");
  } finally {
    setSystemTime();
  }
  expect(drift.STATUS.test("Status: Draft")).toBe(true);
  expect(drift.STATUS.test("**Status:** Approved (2026-12-24)")).toBe(true);
  expect(drift.STATUS.test("Status: Superseded by x.md (2026-12-24)")).toBe(false);
  expect(drift.STATUS.test("## Status")).toBe(false);
});
