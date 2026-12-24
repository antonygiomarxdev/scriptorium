import { test, expect } from "bun:test";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative, sep } from "node:path";
import * as rc from "../scripts/review-doc.ts";
import { approve } from "../scripts/drift.ts";

const FRD = "docs/a/frd/FRD-01-x.md";
const SPEC = "docs/a/specs/SPEC-01-1-x.md";
const RECORD = "docs/reviews/a/specs/SPEC-01-1-x.json";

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

function write(root: string, rel: string, text: string): void {
  const path = join(root, rel);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, text);
}

// PROJECT of the spec's Test cases: config, four approved documents, the draft FRD and ran.ts.
function makeProject(): string {
  const root = mkdtempSync(join(realpathSync.native(tmpdir()), "review-doc-command-"));
  write(root, ".scriptorium/config.json", '{"format":5,"reviewModel":"m"}');
  write(root, "docs/PRODUCT.md", "# PRODUCT: x\n\nStatus: Approved (2026-12-20)\n");
  write(root, "docs/tp/TP.md", "# TP: x\n\nStatus: Approved (2026-12-20)\n");
  write(root, "docs/a/PRD.md", "# PRD: a\n\nStatus: Approved (2026-12-20)\n");
  write(root, "docs/a/tp/TP-01-x.md", "# TP-01: x\n\nStatus: Approved (2026-12-20)\n");
  write(root, FRD, "# FRD-01: x\n\nStatus: Draft\n\n## Rules\n\n| EX-3 | a |\n");
  write(root, "ran.ts", 'import { writeFileSync } from "node:fs";\n' + 'writeFileSync("ran.txt", [process.cwd(), process.env.TEMP, process.env.TMP].join("|"));\n' + 'console.log("out");\n' + 'console.error("err");\n' + "process.exitCode = Number(process.argv[2]);\n");
  return root;
}

// SPEC text from extra header lines after the Rests on line, a Done when body and optional Status line and Rows section.
function specText(header: string[] = [], done = "`bun ran.ts 0`", options: { status?: string; rows?: boolean } = {}): string {
  const lines = ["# SPEC-01-1: x", "", options.status ?? "Status: Draft", "Rests on: ../tp/TP-01-x.md", ...header];
  if (options.rows) lines.push("", "## Rows", "Quoted from: ../frd/FRD-01-x.md", "", "| EX-3 | a |");
  lines.push("", "## Done when", "", done, "");
  return lines.join("\n");
}

function specRecord(root: string): Record<string, unknown> {
  return JSON.parse(readFileSync(join(root, RECORD), "utf8")) as Record<string, unknown>;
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

// One PROJECT for one case, removed in finally.
async function withProject(fn: (root: string) => Promise<void>): Promise<void> {
  const root = makeProject();
  try {
    await fn(root);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

// covers: chain/FRD-18/EX-24
test("EX-24: a draft spec whose done command exits 0 is refused and writes no record", async () => {
  await withProject(async (root) => {
    write(root, SPEC, specText([], "`bun ran.ts 0`"));
    const stand = standIn();
    await expectRefused(stand, root, SPEC, "the done command already passes: bun ran.ts 0");
    expect(existsSync(join(root, "ran.txt"))).toBe(true);
    expect(existsSync(join(root, "docs/reviews"))).toBe(false);
  });
}, 120000);

// covers: chain/FRD-18/EX-24
test("EX-24: a failing done command is recorded and the spec is reviewed", async () => {
  await withProject(async (root) => {
    write(root, SPEC, specText([], "`bun ran.ts 3`"));
    const realTemp = realpathSync.native(tmpdir());
    const stand = standIn();
    // where capitals open the same folder, the command must still be given its real spelling
    const old = { TEMP: process.env.TEMP, TMP: process.env.TMP };
    if (existsSync(realTemp.toUpperCase())) process.env.TEMP = process.env.TMP = realTemp.toUpperCase();
    let result: { code: number };
    try {
      result = await rc.reviewCommand(join(root, SPEC), root, stand.reader);
    } finally {
      for (const [key, value] of Object.entries(old)) {
        if (value === undefined) delete process.env[key];
        else process.env[key] = value;
      }
    }
    expect(result.code).toBe(0);
    expect(readFileSync(join(root, "ran.txt"), "utf8")).toBe(realpathSync.native(root) + "|" + realTemp + "|" + realTemp);
    expect(stand.seen.length).toBe(1);
    const note = stand.seen[0]!;
    expect(note.texts[".review-doc/done.txt"]).toBe("out\nerr\n");
    expect(specRecord(root).done).toBe("out\nerr\n");
    expect(note.texts[".review-doc/ask.md"]!.split("\n")[1]!.startsWith("The done command of this spec was run")).toBe(true);
    expect(note.files).toContain("ran.txt");
  });

  await withProject(async (root) => {
    write(root, SPEC, specText([], "`exit 1`"));
    const stand = standIn();
    const result = await rc.reviewCommand(join(root, SPEC), root, stand.reader);
    expect(result.code).toBe(0);
    expect(stand.seen.length).toBe(1);
    const note = stand.seen[0]!;
    expect(note.files).toContain(".review-doc/done.txt");
    expect(note.texts[".review-doc/done.txt"]).toBe("");
    expect(specRecord(root).done).toBe("");
  });

  await withProject(async (root) => {
    write(root, SPEC, specText([], "`cat <`"));
    const stand = standIn();
    const result = await rc.reviewCommand(join(root, SPEC), root, stand.reader);
    expect(result.code).toBe(0);
    const done = specRecord(root).done;
    expect(typeof done).toBe("string");
    expect((done as string).length).toBeGreaterThan(0);
  });
}, 120000);

// covers: chain/FRD-18/EX-24
test("EX-24: a built spec is reviewed without running its command, while an uncovering one or a never approved one is refused", async () => {
  await withProject(async (root) => {
    write(root, SPEC, specText([], "`bun ran.ts 0`", { rows: true }));
    write(root, "src/b.test.ts", "// " + "cov" + "ers: a/FRD-01/EX-3" + "\n" + 'import { test } from "bun:test";\n');
    const specPath = join(root, SPEC);
    approve(specPath, root, "2026-12-20");
    git(root, "init");
    git(root, "add", "-A");
    git(root, "commit", "-m", "approve");
    writeFileSync(specPath, unapprove(readFileSync(specPath, "utf8")) + "More.\n");

    const stand = standIn();
    const result = await rc.reviewCommand(join(root, SPEC), root, stand.reader);
    expect(result.code).toBe(0);
    expect(stand.seen.length).toBe(1);
    expect(existsSync(join(root, "ran.txt"))).toBe(false);

    rmSync(join(root, "src/b.test.ts"), { force: true });
    const uncovered = standIn();
    await expectRefused(uncovered, root, SPEC, "the done command already passes: bun ran.ts 0");
    expect(existsSync(join(root, "ran.txt"))).toBe(true);
  });

  await withProject(async (root) => {
    write(root, SPEC, specText([], "`bun ran.ts 0`", { rows: true }));
    write(root, "src/b.test.ts", "// " + "cov" + "ers: a/FRD-01/EX-3" + "\n" + 'import { test } from "bun:test";\n');
    const stand = standIn();
    await expectRefused(stand, root, SPEC, "the done command already passes: bun ran.ts 0");
    expect(existsSync(join(root, "ran.txt"))).toBe(true);
    expect(existsSync(join(root, "docs/reviews"))).toBe(false);
  });
}, 120000);

// covers: chain/FRD-18/EX-26
test("EX-26: Stays green with a reason or no command is reviewed without running, while an empty or late reason is refused", async () => {
  await withProject(async (root) => {
    write(root, SPEC, specText(["Stays green: the refactor changes no behavior"]));
    const stand = standIn();
    const result = await rc.reviewCommand(join(root, SPEC), root, stand.reader);
    expect(result.code).toBe(0);
    expect(stand.seen.length).toBe(1);
    expect(existsSync(join(root, "ran.txt"))).toBe(false);
    expect("done" in specRecord(root)).toBe(false);
  });

  await withProject(async (root) => {
    write(root, SPEC, specText(["Stays green: built before its first recorded approval"], "`bun ran.ts 0`", { status: "Status: Approved (2026-12-20)" }));
    const stand = standIn();
    const result = await rc.reviewCommand(join(root, SPEC), root, stand.reader);
    expect(result.code).toBe(0);
    expect(stand.seen.length).toBe(1);
    expect(existsSync(join(root, "ran.txt"))).toBe(false);
    expect("done" in specRecord(root)).toBe(false);
  });

  await withProject(async (root) => {
    write(root, SPEC, specText(["Stays green: x"], "nothing to run here"));
    const stand = standIn();
    const result = await rc.reviewCommand(join(root, SPEC), root, stand.reader);
    expect(result.code).toBe(0);
    expect(stand.seen.length).toBe(1);
    expect(existsSync(join(root, "ran.txt"))).toBe(false);
    expect("done" in specRecord(root)).toBe(false);
  });

  await withProject(async (root) => {
    write(root, SPEC, specText(["Stays green:"], "`exit 0`"));
    const stand = standIn();
    await expectRefused(stand, root, SPEC, "the done command already passes: exit 0");
  });

  await withProject(async (root) => {
    write(root, SPEC, specText(["Stays green:  "], "`exit 0`"));
    const stand = standIn();
    await expectRefused(stand, root, SPEC, "the done command already passes: exit 0");
  });

  await withProject(async (root) => {
    write(root, SPEC, specText([], "Stays green: too late\n\n`exit 0`"));
    const stand = standIn();
    await expectRefused(stand, root, SPEC, "the done command already passes: exit 0");
  });
}, 120000);

// covers: chain/FRD-18/EX-28
test("EX-28: Done when must hold exactly one command at format 2, and neither format 1 nor an FRD runs it", async () => {
  await withProject(async (root) => {
    write(root, ".scriptorium/config.json", '{"format":2,"reviewModel":"m"}');
    write(root, SPEC, specText([], "`bun ran.ts 0`\n`bun ran.ts 1`"));
    const stand = standIn();
    await expectRefused(stand, root, SPEC, "Done when must hold exactly one backticked command");
  });

  await withProject(async (root) => {
    write(root, ".scriptorium/config.json", '{"format":2,"reviewModel":"m"}');
    write(root, SPEC, specText([], "no command here"));
    const stand = standIn();
    await expectRefused(stand, root, SPEC, "Done when must hold exactly one backticked command");
  });

  await withProject(async (root) => {
    write(root, ".scriptorium/config.json", '{"format":1,"reviewModel":"m"}');
    write(root, SPEC, specText([], "`bun ran.ts 0`"));
    const stand = standIn();
    const result = await rc.reviewCommand(join(root, SPEC), root, stand.reader);
    expect(result.code).toBe(0);
    expect(stand.seen.length).toBe(1);
    expect(existsSync(join(root, "ran.txt"))).toBe(false);
  });

  await withProject(async (root) => {
    write(root, ".scriptorium/config.json", '{"reviewModel":"m"}');
    write(root, SPEC, specText([], "`bun ran.ts 0`"));
    const stand = standIn();
    const result = await rc.reviewCommand(join(root, SPEC), root, stand.reader);
    expect(result.code).toBe(0);
    expect(stand.seen.length).toBe(1);
    expect(existsSync(join(root, "ran.txt"))).toBe(false);
  });

  await withProject(async (root) => {
    write(root, FRD, "# FRD-01: x\n\nStatus: Draft\n\n## Rules\n\n| EX-3 | a |\n\n## Done when\n\n`bun ran.ts 0`\n");
    const stand = standIn();
    const result = await rc.reviewCommand(join(root, FRD), root, stand.reader);
    expect(result.code).toBe(0);
    expect(stand.seen.length).toBe(1);
    expect(existsSync(join(root, "ran.txt"))).toBe(false);
  });
}, 120000);

// PATH is "" because without that key alone `claude` is still found on Windows; changing process.env.PATH inside a test does nothing.
function run(cwd: string, script: string, ...args: string[]): { code: number; out: string; err: string } {
  const env: Record<string, string> = {};
  for (const [key, value] of Object.entries(process.env)) {
    if (key.toUpperCase() === "PATH") continue;
    if (value !== undefined) env[key] = value;
  }
  env.PATH = "";
  const r = Bun.spawnSync([process.execPath, script, "review-doc", ...args], { cwd, env, stdout: "pipe", stderr: "pipe" });
  return { code: r.exitCode, out: r.stdout.toString(), err: r.stderr.toString() };
}

// covers: chain/FRD-18/EX-24
// covers: chain/FRD-18/EX-6
// covers: chain/FRD-18/EX-28
// covers: chain/FRD-18/EX-11
// covers: chain/FRD-18/EX-5
test("review-doc refuses as a process through check.ts and cli.ts, with no PATH so claude cannot start", async () => {
  const scripts = [join(import.meta.dir, "../scripts/check.ts"), join(import.meta.dir, "../scripts/cli.ts")];
  const check = scripts[0]!;

  await withProject(async (root) => {
    const specPath = join(root, SPEC);
    write(root, SPEC, specText([], "`exit 0`"));
    write(root, "docs/requests/REQ-6-x.md", "# REQ-6: x\n\nStatus: Accepted\n");

    for (const script of scripts) {
      const r = run(root, script, specPath);
      expect(r.code).toBe(1);
      expect(r.out).toBe("the done command already passes: exit 0\n");
    }

    for (const script of scripts) {
      const r = run(root, script, join(root, "docs/requests/REQ-6-x.md"));
      expect(r.code).toBe(1);
      expect(r.out).toBe("review-doc is for the documents approve takes\n");
    }

    const other = mkdtempSync(join(realpathSync.native(tmpdir()), "review-doc-other-"));
    try {
      write(other, ".scriptorium/config.json", '{"format":9}');
      const plain = run(other, check, specPath);
      expect(plain.code).toBe(1);
      expect(plain.out).toBe("the done command already passes: exit 0\n");
      const upper = specPath.toUpperCase();
      if (existsSync(upper)) {
        const r = run(other, check, upper);
        expect(r.code).toBe(1);
        expect(r.out).toBe("the done command already passes: exit 0\n");
      }
    } finally {
      rmSync(other, { recursive: true, force: true });
    }

    write(root, SPEC, specText([], "`bun ran.ts 0`\n`bun ran.ts 1`"));
    for (const script of scripts) {
      const r = run(root, script, specPath);
      expect(r.code).toBe(1);
      expect(r.out).toBe("Done when must hold exactly one backticked command\n");
    }

    approve(join(root, FRD), root, "2026-12-20");
    for (const script of scripts) {
      const r = run(root, script, join(root, FRD));
      expect(r.code).toBe(1);
      expect(r.out).toBe("nothing changed since the last approval\n");
    }

    for (const script of scripts) {
      const missing = run(root, script, join(root, "docs/nope.md"));
      expect(missing.code).toBe(2);
      const none = run(root, script);
      expect(none.code).toBe(2);
    }
  });

  await withProject(async (root) => {
    write(root, ".scriptorium/config.json", '{"format":5}');
    for (const script of scripts) {
      const r = run(root, script, join(root, FRD));
      expect(r.code).toBe(1);
      expect(r.out).toBe("reviewModel is not set in the project configuration\n");
    }
  });
}, 120000);
