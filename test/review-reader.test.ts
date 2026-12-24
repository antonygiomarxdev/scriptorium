import { test, expect } from "bun:test";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { readAnswer } from "../src/review/reader.ts";

const READER = join(import.meta.dir, "..", "src", "review", "reader.ts");
const FINE = "it can be built as it is";
const OK = '{"type":"result","subtype":"success","result":"a\\nRESULT: OK"}';

const FAKE = `import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
let stdin = "";
try {
  const chunks: Buffer[] = [];
  for await (const chunk of process.stdin) chunks.push(Buffer.from(chunk));
  stdin = Buffer.concat(chunks).toString("utf8");
} catch {}
const dir = import.meta.dir;
writeFileSync(join(dir, "call.json"), JSON.stringify({
  args: process.argv.slice(2),
  cwd: process.cwd(),
  stdin,
}));
process.stdout.write(readFileSync(join(dir, "stdout.txt"), "utf8"));
process.stderr.write(readFileSync(join(dir, "stderr.txt"), "utf8"));
process.exitCode = Number(readFileSync(join(dir, "code.txt"), "utf8"));
`;

interface Dirs {
  base: string;
  bin: string;
  copy: string;
}

function makeDirs(): Dirs {
  const base = mkdtempSync(join(realpathSync.native(tmpdir()), "review-reader-"));
  const bin = join(base, "bin");
  const copy = join(base, "copy");
  mkdirSync(bin);
  mkdirSync(copy);
  writeFileSync(join(bin, "fake.ts"), FAKE);
  writeFileSync(join(bin, "claude.cmd"), '@"%FAKE_BUN%" "%~dp0fake.ts" %*');
  const shell = join(bin, "claude");
  writeFileSync(shell, `#!/bin/sh\nexec "${process.execPath}" "${join(bin, "fake.ts")}" "$@"\n`);
  chmodSync(shell, 0o755);
  const run = `import { claudeReader } from ${JSON.stringify(READER)};\nconst result = await claudeReader(${JSON.stringify(copy)}, "claude-sonnet-5-6");\nprocess.stdout.write(JSON.stringify(result));\n`;
  writeFileSync(join(bin, "run.ts"), run);
  return { base, bin, copy };
}

function childEnv(pathValue: string): Record<string, string> {
  const env: Record<string, string> = {};
  for (const [key, value] of Object.entries(process.env)) {
    if (value === undefined) continue;
    if (key.toLowerCase() === "path") continue;
    env[key] = value;
  }
  env.PATH = pathValue;
  env.FAKE_BUN = process.execPath;
  return env;
}

interface Outcome {
  result: any;
  call: any;
  stdout: string;
  stderr: string;
}

async function runCase(dirs: Dirs, opts: { stdout: string; stderr: string; code: number; path?: string }): Promise<Outcome> {
  writeFileSync(join(dirs.bin, "stdout.txt"), opts.stdout);
  writeFileSync(join(dirs.bin, "stderr.txt"), opts.stderr);
  writeFileSync(join(dirs.bin, "code.txt"), String(opts.code));
  const proc = Bun.spawn([process.execPath, join(dirs.bin, "run.ts")], {
    env: childEnv(opts.path ?? dirs.bin),
    cwd: dirs.copy,
    stdin: "pipe",
    stdout: "pipe",
    stderr: "pipe",
  });
  proc.stdin.write("x");
  proc.stdin.end();
  const [stdout, stderr, code] = await Promise.all([new Response(proc.stdout).text(), new Response(proc.stderr).text(), proc.exited]);
  if (code !== 0) throw new Error(`run.ts exited ${code}\nstdout: ${stdout}\nstderr: ${stderr}`);
  const result = JSON.parse(stdout);
  const callPath = join(dirs.bin, "call.json");
  const call = existsSync(callPath) ? JSON.parse(readFileSync(callPath, "utf8")) : undefined;
  return { result, call, stdout, stderr };
}

const ARGS = ["-p", "Follow the instructions in .review-doc/ask.md", "--model", "claude-sonnet-5-6", "--effort", "medium", "--restricted", "--tools", "Read,Grep,Glob", "--strict-mcp-config", "--output-format", "json"];

// covers: chain/TP-18/B-4
test("claudeReader reads stdout OK and runs in the copy", async () => {
  const dirs = makeDirs();
  try {
    const out = await runCase(dirs, { stdout: OK, stderr: "", code: 0 });
    expect(out.result).toEqual({ text: "a\nRESULT: OK" });
    expect(out.call.cwd ? realpathSync(out.call.cwd) : "").toBe(realpathSync(dirs.copy));
    expect(out.call.stdin).toBe("");
    expect(out.call.args).toEqual(ARGS);
  } finally {
    rmSync(dirs.base, { recursive: true, force: true });
  }
});

// covers: chain/TP-18/B-4
test("claudeReader reads OK from an array with a system item", async () => {
  const dirs = makeDirs();
  try {
    const out = await runCase(dirs, { stdout: `[{"type":"system"},${OK}]`, stderr: "", code: 0 });
    expect(out.result).toEqual({ text: "a\nRESULT: OK" });
  } finally {
    rmSync(dirs.base, { recursive: true, force: true });
  }
});

// covers: chain/TP-18/B-4
test("claudeReader returns the result as error when the exit code is not 0", async () => {
  const dirs = makeDirs();
  try {
    const stdout = '{"type":"result","subtype":"success","result":"Not logged in"}';
    const out = await runCase(dirs, { stdout, stderr: "x", code: 1 });
    expect(out.result).toEqual({ error: "Not logged in" });
  } finally {
    rmSync(dirs.base, { recursive: true, force: true });
  }
});

// covers: chain/TP-18/B-4
test("claudeReader returns trimmed stderr without a result", async () => {
  const dirs = makeDirs();
  try {
    const stdout = '{"type":"result","subtype":"error_max_turns"}';
    const out = await runCase(dirs, { stdout, stderr: "too many turns\n", code: 1 });
    expect(out.result).toEqual({ error: "too many turns" });
  } finally {
    rmSync(dirs.base, { recursive: true, force: true });
  }
});

// covers: chain/TP-18/B-4
test("claudeReader returns trimmed stderr when stdout is empty", async () => {
  const dirs = makeDirs();
  try {
    const out = await runCase(dirs, { stdout: "", stderr: "error: unknown option '--restricted'\n", code: 1 });
    expect(out.result).toEqual({ error: "error: unknown option '--restricted'" });
  } finally {
    rmSync(dirs.base, { recursive: true, force: true });
  }
});

// covers: chain/TP-18/B-4
test("claudeReader returns an empty error for output without a result object", async () => {
  for (const stdout of ["not json", "null", "[null]"]) {
    const dirs = makeDirs();
    try {
      const out = await runCase(dirs, { stdout, stderr: "", code: 0 });
      expect(out.result).toEqual({ error: "" });
    } finally {
      rmSync(dirs.base, { recursive: true, force: true });
    }
  }
});

// covers: chain/TP-18/B-4
test("claudeReader needs the subtype success and a text, also with exit code 0", async () => {
  const cases = [
    { stdout: '{"type":"result","subtype":"error_during_execution","result":"partial"}', error: "partial" },
    { stdout: '{"type":"result","subtype":"success","result":""}', error: "x" },
  ];
  for (const { stdout, error } of cases) {
    const dirs = makeDirs();
    try {
      const out = await runCase(dirs, { stdout, stderr: "x", code: 0 });
      expect(out.result).toEqual({ error });
    } finally {
      rmSync(dirs.base, { recursive: true, force: true });
    }
  }
});

// covers: chain/TP-18/B-4
test("claudeReader returns the spawn error when PATH is empty", async () => {
  const dirs = makeDirs();
  try {
    const out = await runCase(dirs, { stdout: OK, stderr: "", code: 0, path: "" });
    expect(typeof out.result.error).toBe("string");
    expect(out.result.error).toContain("claude");
  } finally {
    rmSync(dirs.base, { recursive: true, force: true });
  }
});

// covers: chain/TP-18/B-4
test("readAnswer reads OK and GAPS answers", () => {
  expect(readAnswer(`${FINE}\nRESULT: OK`)).toEqual({ gaps: 0, answer: FINE });
  expect(readAnswer("RESULT: OK")).toEqual({ gaps: 0, answer: FINE });
  expect(readAnswer("It can be built as it is.\n\n1. MINOR x\n\nRESULT: OK\n\n\n")).toEqual({
    gaps: 0,
    answer: "It can be built as it is.\n\n1. MINOR x",
  });
  expect(readAnswer("1. MINOR x\nRESULT: OK")).toEqual({ gaps: 0, answer: `${FINE}\n\n1. MINOR x` });
});

// covers: chain/TP-18/B-4
test("readAnswer counts MUST lines from the last list start", () => {
  const text = "1. MUST early\n2. MUST early\n\nSorted:\n1. **MUST** a\n   1. MUST nested\n2. MUST: b\n3. MINOR c\nRESULT: GAPS 2";
  expect(readAnswer(text)).toEqual({
    gaps: 2,
    answer: "1. MUST early\n2. MUST early\n\nSorted:\n1. **MUST** a\n   1. MUST nested\n2. MUST: b\n3. MINOR c",
  });
  expect(readAnswer("1. MUST a\r\nRESULT: GAPS 1")).toEqual({ gaps: 1, answer: "1. MUST a" });
  expect(readAnswer("1. MUST a\r\n2. MINOR b\r\nRESULT: GAPS 1\r\n")).toEqual({ gaps: 1, answer: "1. MUST a\n2. MINOR b" });
  expect(readAnswer("1. __MUST__ a\nRESULT: GAPS 1")).toEqual({ gaps: 1, answer: "1. __MUST__ a" });
  expect(readAnswer("1. MUST a\n1.5 MB is over the limit\nRESULT: GAPS 1")).toEqual({
    gaps: 1,
    answer: "1. MUST a\n1.5 MB is over the limit",
  });
});

// covers: chain/TP-18/B-4
test("readAnswer returns undefined for malformed or mismatched answers", () => {
  const inputs = ["looks good", "", "1. MUST a\nRESULT: OK", "1. MUST a\nRESULT: GAPS 2", "1. __MUST__ a\nRESULT: OK", "1. MINOR a\nRESULT: GAPS 0", "MUST a\nRESULT: GAPS 1", "1. MUSTARD\nRESULT: GAPS 1", `${FINE}\n**RESULT: OK**`, `${FINE}\nRESULT: OK.`, "RESULT: OK\nThanks"];
  for (const input of inputs) expect(readAnswer(input)).toBeUndefined();
});
