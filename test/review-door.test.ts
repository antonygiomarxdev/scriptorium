import { test, expect } from "bun:test";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative, sep } from "node:path";
import { type Facts, claudeReader, readRecord, reviewDoc } from "../src/review/index.ts";
import { reviewModel } from "../scripts/format.ts";

const DOC = "docs/a/frd/FRD-01-x.md";
const TEXT = "# FRD-01: x\n";
const RECORD = "docs/reviews/a/frd/FRD-01-x.json";
const FINE = "it can be built as it is";
const GAP = "1. MUST a\nRESULT: GAPS 1";
const NO = "the reader gave no result: run review-doc again";

type Answer = { text: string } | { error: string };
type Note = { copy: string; model: string; texts: Record<string, string> };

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
  for (const rel of filesIn(copy)) out[rel] = readFileSync(join(copy, rel), "utf8");
  return out;
}

function makeRoot(): string {
  const root = mkdtempSync(join(realpathSync.native(tmpdir()), "review-door-"));
  mkdirSync(dirname(join(root, DOC)), { recursive: true });
  writeFileSync(join(root, DOC), TEXT);
  return root;
}

function factsFor(root: string, extra: Partial<Facts> = {}): Facts {
  return {
    root,
    doc: DOC,
    files: [DOC],
    restsOn: ["docs/a/PRD.md"],
    model: "m",
    date: "2026-12-23",
    home: ["C:/Users/ana"],
    fingerprint: (t: string) => "f:" + t,
    ...extra,
  };
}

function recorded(notes: Note[], answer: Answer) {
  return async (copy: string, model: string): Promise<Answer> => {
    notes.push({ copy, model, texts: snapshot(copy) });
    return answer;
  };
}

// covers: chain/FRD-18/EX-1
test("EX-1: FINE and RESULT: OK prints FINE, exits 0, and writes the record without done", async () => {
  const root = makeRoot();
  try {
    expect(typeof readRecord).toBe("function");
    expect(typeof claudeReader).toBe("function");
    const notes: Note[] = [];
    const result = await reviewDoc(factsFor(root), recorded(notes, { text: `${FINE}\nRESULT: OK` }));
    expect(result).toEqual({ code: 0, lines: [FINE] });
    const raw = JSON.parse(readFileSync(join(root, RECORD), "utf8"));
    expect(raw).toEqual({ content: "f:# FRD-01: x\n", gaps: 0, answer: FINE, model: "m", date: "2026-12-23", inARow: 0 });
    expect("done" in raw).toBe(false);
    expect(readRecord(root, DOC)).toEqual(raw);
    expect(notes.length).toBe(1);
    expect(notes[0]!.model).toBe("m");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}, 120000);

// covers: chain/FRD-18/EX-2
test("EX-2: two MUST gaps and one MINOR prints the three lines, exits 1, and records two gaps", async () => {
  const root = makeRoot();
  try {
    const answer = "1. MUST a\n2. MUST b\n3. MINOR c";
    const notes: Note[] = [];
    const result = await reviewDoc(factsFor(root), recorded(notes, { text: `${answer}\nRESULT: GAPS 2` }));
    expect(result).toEqual({ code: 1, lines: [answer] });
    expect(readRecord(root, DOC)).toEqual({
      content: "f:# FRD-01: x\n",
      gaps: 2,
      answer,
      model: "m",
      date: "2026-12-23",
      inARow: 1,
    });
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}, 120000);

// covers: chain/FRD-18/EX-4
test("EX-4: an error or a text without an answer prints NO and the text, exits 1, and leaves the record bytes unchanged", async () => {
  const root = makeRoot();
  try {
    const notes: Note[] = [];
    const facts = factsFor(root);
    const first = await reviewDoc(facts, recorded(notes, { text: GAP }));
    expect(first.code).toBe(1);
    const file = join(root, RECORD);
    const before = readFileSync(file);
    const cases: { answer: Answer; lines: string[] }[] = [
      { answer: { error: "Not logged in" }, lines: [NO, "Not logged in"] },
      { answer: { error: "" }, lines: [NO] },
      { answer: { text: "looks good" }, lines: [NO, "looks good"] },
    ];
    for (const { answer, lines } of cases) {
      const result = await reviewDoc(facts, recorded(notes, answer));
      expect(result).toEqual({ code: 1, lines });
      expect(readFileSync(file).equals(before)).toBe(true);
    }
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}, 120000);

// covers: chain/FRD-18/EX-12
test("EX-12: the third and fourth reviews in a row with a gap add the line telling the owner", async () => {
  const root = makeRoot();
  try {
    const notes: Note[] = [];
    const facts = factsFor(root);
    const owner = (n: number) => `${n} reviews in a row list a gap: tell the owner that the document is probably too large or a decision is missing`;
    const expected = [["1. MUST a"], ["1. MUST a"], ["1. MUST a", owner(3)], ["1. MUST a", owner(4)]];
    for (const lines of expected) {
      const result = await reviewDoc(facts, recorded(notes, { text: GAP }));
      expect(result).toEqual({ code: 1, lines });
    }
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}, 120000);

// covers: chain/FRD-18/EX-13
test("EX-13: GAP, GAP, OK, GAP leaves inARow 1, 2, 0, 1 and prints one line each time", async () => {
  const root = makeRoot();
  try {
    const notes: Note[] = [];
    const facts = factsFor(root);
    const answers: Answer[] = [{ text: GAP }, { text: GAP }, { text: "RESULT: OK" }, { text: GAP }];
    const counts = [1, 2, 0, 1];
    const lines = [["1. MUST a"], ["1. MUST a"], [FINE], ["1. MUST a"]];
    const codes: (0 | 1)[] = [1, 1, 0, 1];
    for (let i = 0; i < answers.length; i++) {
      const result = await reviewDoc(facts, recorded(notes, answers[i]!));
      expect(result).toEqual({ code: codes[i]!, lines: lines[i]! });
      expect(result.lines.length).toBe(1);
      expect(readRecord(root, DOC)!.inARow).toBe(counts[i]!);
    }
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}, 120000);

// covers: chain/FRD-18/EX-1
test("EX-1: the copy holds DOC and the question files, the content comes before the reader, and the copy is gone afterwards", async () => {
  const root = makeRoot();
  try {
    const notes: Note[] = [];
    const facts = factsFor(root, { approved: "OLD", done: "" });
    const result = await reviewDoc(facts, async (copy, model) => {
      notes.push({ copy, model, texts: snapshot(copy) });
      writeFileSync(join(copy, DOC), "z");
      writeFileSync(join(root, DOC), "z");
      return { text: "1. MUST C:\\Users\\ana\\x\nRESULT: GAPS 1" };
    });
    expect(result).toEqual({ code: 1, lines: ["1. MUST C:\\Users\\ana\\x"] });
    expect(readRecord(root, DOC)).toEqual({
      content: "f:# FRD-01: x\n",
      gaps: 1,
      answer: "1. MUST <home>\\x",
      model: "m",
      date: "2026-12-23",
      done: "",
      inARow: 1,
    });
    expect(notes.length).toBe(1);
    const note = notes[0]!;
    expect(Object.keys(note.texts).sort()).toEqual([".review-doc/approved.md", ".review-doc/ask.md", ".review-doc/done.txt", DOC]);
    expect(note.texts[".review-doc/approved.md"]).toBe("OLD");
    expect(note.texts[".review-doc/done.txt"]).toBe("");
    const question = note.texts[".review-doc/ask.md"]!.split("\n")[0]!;
    expect(question).toContain("You did not write docs/a/frd/FRD-01-x.md. ");
    expect(question).toContain("It rests on docs/a/PRD.md. ");
    expect(readFileSync(join(root, DOC), "utf8")).toBe("z");
    expect(existsSync(note.copy)).toBe(false);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}, 120000);

// covers: chain/FRD-18/EX-4
test("EX-4: an empty files list exits 1 saying the document is not in the copy, does not call the reader, and writes no reviews folder", async () => {
  const root = makeRoot();
  try {
    const notes: Note[] = [];
    const result = await reviewDoc(factsFor(root, { files: [] }), recorded(notes, { text: GAP }));
    expect(result).toEqual({ code: 1, lines: ["docs/a/frd/FRD-01-x.md is not in the copy: git ignores it"] });
    expect(notes.length).toBe(0);
    expect(existsSync(join(root, "docs", "reviews"))).toBe(false);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}, 120000);

// covers: chain/FRD-18/EX-1
test("EX-1: reviewModel reads a non-empty text and gives undefined for a missing file or a bad value", () => {
  const root = makeRoot();
  try {
    expect(reviewModel(root)).toBeUndefined();
    mkdirSync(join(root, ".scriptorium"), { recursive: true });
    const config = join(root, ".scriptorium", "config.json");
    writeFileSync(config, '{"reviewModel":"claude-sonnet-5-6"}');
    expect(reviewModel(root)).toBe("claude-sonnet-5-6");
    for (const text of ['{"format":5}', '{"reviewModel":""}', '{"reviewModel":3}', "{", "null"]) {
      writeFileSync(config, text);
      expect(reviewModel(root)).toBeUndefined();
    }
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}, 120000);
