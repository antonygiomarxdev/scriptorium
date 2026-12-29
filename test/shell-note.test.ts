import { afterAll, expect, test } from "bun:test";
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, statSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { samePath } from "../scripts/paths.ts";
import { dropNotes, readNotes, writeNote, type Note } from "../src/shell/index.ts";

const ENV_NAMES = ["TEMP", "TMP", "TMPDIR"] as const;
const oldEnv = Object.fromEntries(ENV_NAMES.map((name) => [name, process.env[name]])) as Record<(typeof ENV_NAMES)[number], string | undefined>;
const T = mkdtempSync(join(tmpdir(), "shell-note-"));
for (const name of ENV_NAMES) process.env[name] = T;
const HOME = join(tmpdir(), "scriptorium-shell");
const W1 = join(T, "w1");
const W2 = join(T, "w2");
for (const worktree of [W1, W2]) {
  mkdirSync(worktree, { recursive: true });
  writeFileSync(join(worktree, ".git"), "gitdir: elsewhere\n");
}

afterAll(() => {
  for (const name of ENV_NAMES) {
    const old = oldEnv[name];
    if (old === undefined) delete process.env[name];
    else process.env[name] = old;
  }
  rmSync(T, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
});

const noteFileOf = (session: string, worktree: string): string => {
  const hash = createHash("sha256").update(samePath(worktree)).digest("hex").slice(0, 16);
  return join(HOME, session, hash + ".json");
};

const noteOf = (worktree: string, since: number, told: string[] = []): Note => ({ worktree, since, told });

type Child = {
  first: Promise<void>;
  done: Promise<number | null>;
  output: () => string;
  errors: () => string;
};

function startChild(code: string): Child {
  const proc = spawn(process.execPath, ["-e", code], { env: { ...process.env } });
  let out = "";
  let err = "";
  let sawLine = false;
  proc.stdout.setEncoding("utf8");
  proc.stderr.setEncoding("utf8");
  const first = new Promise<void>((resolve, reject) => {
    proc.stdout.on("data", (chunk: string) => {
      out += chunk;
      if (!sawLine && out.includes("\n")) {
        sawLine = true;
        resolve();
      }
    });
    proc.stderr.on("data", (chunk: string) => {
      err += chunk;
    });
    proc.on("exit", (code) => {
      if (!sawLine) reject(new Error(`child exited ${code} before its first line: ${err}`));
    });
  });
  const done = new Promise<number | null>((resolve) => proc.on("exit", (code) => resolve(code)));
  return { first, done, output: () => out, errors: () => err };
}

// covers: chain/TP-04/B-5
test("case 1: readNotes reads what was written, for its session only", () => {
  expect(readNotes("s")).toEqual([]);
  const a = noteOf(W1, 5, ["src/a.ts"]);
  const b = noteOf(W2, 6, ["src/b.ts"]);
  writeNote("s", a);
  writeNote("s", b);
  const notes = readNotes("s");
  expect(notes).toHaveLength(2);
  expect(notes).toContainEqual(a);
  expect(notes).toContainEqual(b);
  expect(readNotes("other")).toEqual([]);
  const files = readdirSync(join(HOME, "s"));
  expect(files).toHaveLength(2);
  for (const file of files) expect(file.endsWith(".json")).toBe(true);
});

// covers: chain/TP-04/B-5
test("case 2: a second write replaces the note of the same worktree", () => {
  writeNote("s", noteOf(W1, 9, ["src/new.ts"]));
  let ofW1 = readNotes("s").filter((n) => samePath(n.worktree) === samePath(W1));
  expect(ofW1).toHaveLength(1);
  expect(ofW1[0]!.since).toBe(9);
  const upper = W1.toUpperCase();
  if (samePath(W1) !== samePath(upper)) return;
  writeNote("s", noteOf(upper, 10));
  ofW1 = readNotes("s").filter((n) => samePath(n.worktree) === samePath(W1));
  expect(ofW1).toHaveLength(1);
  expect(ofW1[0]!.since).toBe(10);
});

// covers: chain/TP-04/B-5
test("case 3: a broken note and a note without its fields are left out and stay", () => {
  const before = readNotes("s");
  expect(before).toHaveLength(2);
  const broken = join(HOME, "s", "x.json");
  const short = join(HOME, "s", "y.json");
  writeFileSync(broken, "{");
  writeFileSync(short, JSON.stringify({ worktree: W1 }));
  const notes = readNotes("s");
  expect(notes.map((n) => samePath(n.worktree)).sort()).toEqual(before.map((n) => samePath(n.worktree)).sort());
  expect(existsSync(broken)).toBe(true);
  expect(existsSync(short)).toBe(true);
});

// covers: chain/TP-04/B-5
test("case 4: a note whose worktree lost its .git is deleted and left out", () => {
  const w2File = noteFileOf("s", W2);
  expect(existsSync(w2File)).toBe(true);
  rmSync(join(W2, ".git"));
  const notes = readNotes("s");
  expect(notes.map((n) => samePath(n.worktree))).toEqual([samePath(W1)]);
  expect(existsSync(w2File)).toBe(false);
});

// covers: chain/TP-04/B-5
test("case 5: dropNotes drops its session only, and bad session names do nothing", () => {
  const kept = noteOf(W1, 20, ["src/keep.ts"]);
  writeNote("keep", kept);
  expect(readNotes("s").length).toBeGreaterThan(0);
  dropNotes("s");
  expect(readNotes("s")).toEqual([]);
  expect(existsSync(join(HOME, "s"))).toBe(false);
  expect(readNotes("keep")).toContainEqual(kept);
  dropNotes("no-note");
  const sessions = readdirSync(HOME).sort();
  const root = readdirSync(T).sort();
  for (const bad of ["", ".."]) {
    writeNote(bad, noteOf(W1, 1));
    dropNotes(bad);
    expect(readNotes(bad)).toEqual([]);
    expect(existsSync(T)).toBe(true);
    expect(readNotes("keep")).toContainEqual(kept);
    expect(readdirSync(HOME).sort()).toEqual(sessions);
    expect(readdirSync(T).sort()).toEqual(root);
  }
});

// covers: chain/TP-04/B-5
test("case 6: the first write of a session deletes notes older than 7 days", () => {
  const daysAgo = (days: number) => new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  writeNote("old", noteOf(W1, 1));
  writeNote("live", noteOf(W1, 1));
  const oldFile = noteFileOf("old", W1);
  const liveFile = noteFileOf("live", W1);
  utimesSync(oldFile, daysAgo(8), daysAgo(8));
  utimesSync(liveFile, daysAgo(6), daysAgo(6));
  writeNote("new", noteOf(W1, 2));
  expect(existsSync(oldFile)).toBe(false);
  expect(existsSync(liveFile)).toBe(true);
  expect(existsSync(join(HOME, "old"))).toBe(true);
  writeNote("old2", noteOf(W1, 3));
  const old2File = noteFileOf("old2", W1);
  utimesSync(old2File, daysAgo(8), daysAgo(8));
  writeNote("new", noteOf(W1, 4));
  expect(existsSync(old2File)).toBe(true);
});

// covers: chain/TP-04/B-5
test("case 7: notes stay whole and without temporary files while hooks run at the same time", async () => {
  const file = noteFileOf("t", W1);
  const stop = join(T, "stop");
  writeNote("t", noteOf(W1, 1));
  expect(existsSync(file)).toBe(true);
  const readerCode = `
const fs = require("node:fs");
const file = ${JSON.stringify(file)};
const stop = ${JSON.stringify(stop)};
let first = false;
let bad = false;
while (!fs.existsSync(stop)) {
  let text;
  try {
    text = fs.readFileSync(file, "utf8");
  } catch {
    continue;
  }
  try {
    JSON.parse(text);
  } catch {
    console.log("BAD:" + text);
    bad = true;
    break;
  }
  if (!first) {
    console.log("first");
    first = true;
  }
}
process.exit(bad ? 1 : 0);
`;
  const stop2 = join(T, "stop2");
  const noteModule = pathToFileURL(join(import.meta.dir, "..", "src", "shell", "index.ts")).href;
  const writerCode = `
import { existsSync } from "node:fs";
import { writeNote } from ${JSON.stringify(noteModule)};
const stop = ${JSON.stringify(stop2)};
const worktree = ${JSON.stringify(W1)};
let first = false;
while (!existsSync(stop)) {
  writeNote("d", { worktree, since: Date.now(), told: [] });
  if (!first) {
    console.log("first");
    first = true;
  }
}
`;
  let reader: Child | undefined;
  let writer: Child | undefined;
  try {
    reader = startChild(readerCode);
    await reader.first;
    for (let i = 0; i < 100; i++) writeNote("t", noteOf(W1, 100 + i, [`src/${i}.ts`]));
    writeFileSync(stop, "stop");
    expect(await reader.done).toBe(0);
    expect(reader.output()).toContain("first");
    expect(reader.output()).not.toContain("BAD");

    const last = noteOf(W1, 999, ["src/last.ts"]);
    writeNote("t", last);
    expect(readNotes("t")).toEqual([last]);
    for (const session of readdirSync(HOME)) {
      for (const name of readdirSync(join(HOME, session))) expect(name.endsWith(".tmp")).toBe(false);
    }

    writer = startChild(writerCode);
    await writer.first;
    for (let i = 0; i < 40; i++) dropNotes("d");
    writeFileSync(stop2, "stop2");
    expect(await writer.done).toBe(0);

    rmSync(HOME, { recursive: true, force: true });
    writeFileSync(HOME, "not a folder");
    expect(() => writeNote("x", noteOf(W1, 1))).toThrow(`its note cannot be written in ${join(HOME, "x")}`);
    rmSync(HOME, { force: true });
  } finally {
    writeFileSync(stop, "stop");
    writeFileSync(stop2, "stop2");
    if (reader) await reader.done;
    if (writer) await writer.done;
  }
});

// covers: chain/TP-04/B-5
test("case 8: where modes are kept, the shell folder is 1777 and the session folder 700", () => {
  const probe = join(T, "mode-probe");
  writeFileSync(probe, "x", { mode: 0o640 });
  const keepsModes = (statSync(probe).mode & 0o777) === 0o640;
  rmSync(probe, { force: true });
  if (!keepsModes) return;
  rmSync(HOME, { recursive: true, force: true });
  writeNote("s", noteOf(W1, 1));
  expect(statSync(HOME).mode & 0o7777).toBe(0o1777);
  expect(statSync(join(HOME, "s")).mode & 0o7777).toBe(0o700);
});
