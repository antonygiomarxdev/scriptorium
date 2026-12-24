import { test, expect } from "bun:test";
import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { writeRecord, readRecord, recordPath, mask } from "../src/review/record.ts";
import { lintDocs, loadPhrases } from "../scripts/lint-docs.ts";

const tempRoot = () => mkdtempSync(join(tmpdir(), "review-record-"));

// covers: chain/FRD-18/EX-8
test("EX-8: first home, the six paths are masked in answer and done", () => {
  const root = tempRoot();
  const answer = ["C:\\Users\\ana\\app\\a.md", "C:/Users/ana/app/b.md", "C:\\\\Users\\\\ana\\\\app\\\\c.md", "c:\\users\\ana\\app\\d.md", "C:\\Users\\anabel\\e.md", "/c/Users/ana/h.md"].join("\n");
  const masked = ["<home>\\app\\a.md", "<home>/app/b.md", "<home>\\\\app\\\\c.md", "<home>\\app\\d.md", "<home>bel\\e.md", "<home>/h.md"];
  writeRecord(root, "docs/chain/frd/FRD-18-x.md", { content: "abc", gaps: 1, answer, model: "m", date: "2026-12-24", done: "C:\\Users\\ana\\app\\a.md", inARow: 1 }, ["C:\\Users\\ana"]);
  const record = readRecord(root, "docs/chain/frd/FRD-18-x.md");
  expect(record!.answer.split("\n")).toEqual(masked);
  expect(record!.done).toBe("<home>\\app\\a.md");
}, 120000);

// covers: chain/FRD-18/EX-8
test("EX-8: other homes, each form is masked", () => {
  expect(mask("src/root/index.ts", ["/root"])).toBe("src<home>/index.ts");
  expect(mask("/home/ana/f.md /data/home/ana/g.md", ["/home/ana", "/data/home/ana"])).toBe("<home>/f.md <home>/g.md");
  expect(mask("/home/ana/f.md /data/home/ana/g.md", ["/data/home/ana", "/home/ana"])).toBe("<home>/f.md <home>/g.md");
}, 120000);

// covers: chain/FRD-18/EX-8
test("EX-8: hard inputs of mask", () => {
  expect(mask("/C/USERS/ANA/x $&", ["C:/Users/ana"])).toBe("<home>/x $&");
  expect(mask("C:\\Users\\ana.b\\x C:\\Users\\anaXb\\x", ["C:\\Users\\ana.b\\"])).toBe("<home>\\x C:\\Users\\anaXb\\x");
  expect(mask("a/b", [""])).toBe("a/b");
}, 120000);

// covers: chain/FRD-18/EX-8
test("EX-8: the record file path, exact JSON lines, no done key, and a second write replaces the first", () => {
  expect(recordPath("docs/chain/frd/FRD-18-x.md")).toBe("docs/reviews/chain/frd/FRD-18-x.json");
  expect(recordPath("docs/PRODUCT.md")).toBe("docs/reviews/PRODUCT.json");

  const root = tempRoot();
  const doc = "docs/chain/frd/FRD-18-x.md";
  const file = join(root, recordPath(doc));
  const full = { content: "abc", gaps: 1, answer: "1. MUST x", model: "m", date: "2026-12-24", done: "", inARow: 1 };
  writeRecord(root, doc, full, []);
  const expected = ["{", '  "content": "abc",', '  "gaps": 1,', '  "answer": "1. MUST x",', '  "model": "m",', '  "date": "2026-12-24",', '  "done": "",', '  "inARow": 1', "}"].join("\n") + "\n";
  expect(readFileSync(file, "utf8")).toBe(expected);

  const noDone = { content: "abc", gaps: 1, answer: "1. MUST x", model: "m", date: "2026-12-24", inARow: 1 };
  writeRecord(root, doc, noDone, []);
  expect("done" in JSON.parse(readFileSync(file, "utf8"))).toBe(false);

  const second = { content: "def", gaps: 0, answer: "1. MUST y", model: "m2", date: "2026-12-25", inARow: 2 };
  writeRecord(root, doc, second, []);
  expect(readRecord(root, doc)).toEqual(second);
}, 120000);

// covers: chain/FRD-18/EX-8
test("EX-8: no record when the file is missing or malformed", () => {
  const root = tempRoot();
  const doc = "docs/chain/frd/FRD-18-x.md";
  expect(readRecord(root, doc)).toBeUndefined();
  const file = join(root, recordPath(doc));
  mkdirSync(dirname(file), { recursive: true });
  const base = { content: "abc", gaps: 1, answer: "1. MUST x", model: "m", date: "2026-12-24", inARow: 1 };
  const wrong = [{ gaps: "1" }, { gaps: -1 }, { gaps: 1.5 }, { inARow: "1" }, { inARow: -1 }, { done: 3 }].map((field) => JSON.stringify({ ...base, ...field }));
  const bad = ["{", "null", "[]", '{"content":"abc"}', ...wrong];
  for (const content of bad) {
    writeFileSync(file, content);
    expect(readRecord(root, doc)).toBeUndefined();
  }
}, 120000);

// covers: chain/FRD-18/EX-30
test("EX-30: a draft FRD and its review record under a slice folder with an accent are committed with no changeset", () => {
  for (const slice of ["pickups", "caf\u00e9"]) {
    const box = tempRoot();
    const root = join(box, "larder");
    cpSync(join(import.meta.dir, "..", "examples", "larder"), root, { recursive: true });
    if (slice !== "pickups") renameSync(join(root, "docs", "pickups"), join(root, "docs", slice));
    mkdirSync(join(root, ".changeset"), { recursive: true });
    writeFileSync(join(root, ".changeset", "config.json"), "{}");
    mkdirSync(join(root, ".scriptorium"), { recursive: true });
    writeFileSync(join(root, ".scriptorium", "config.json"), '{"format":2}');
    const git = (args: string[]) => execFileSync("git", args, { cwd: root, encoding: "utf8" });
    git(["init", "-q"]);
    git(["add", "-A"]);
    git(["-c", "user.name=t", "-c", "user.email=t@example.com", "-c", "commit.gpgsign=false", "commit", "-q", "-m", "first"]);

    const frdRel = `docs/${slice}/frd/FRD-02-cancel-a-booking.md`;
    const frdFile = join(root, frdRel);
    writeFileSync(frdFile, readFileSync(frdFile, "utf8").replace("One question is open:", "One question is still open:"));
    const before = lintDocs(root, loadPhrases());

    writeRecord(root, frdRel, { content: "abc", gaps: 1, answer: "1. MUST Summary: " + loadPhrases()[0], model: "m", date: "2026-12-24", inARow: 0 }, []);
    git(["add", "-A"]);

    const r = Bun.spawnSync([process.execPath, join(import.meta.dir, "..", "scripts", "pre-commit.ts")], { cwd: root });
    expect(r.exitCode).toBe(0);
    expect(r.stdout.toString()).toContain("Scriptorium: 1 documents pass");
    expect(lintDocs(root, loadPhrases())).toEqual(before);
  }
}, 120000);
