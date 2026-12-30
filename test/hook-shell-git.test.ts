import { expect, test } from "bun:test";
import { mkdirSync, realpathSync, renameSync, utimesSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gateFile } from "../scripts/gate.ts";
import { chain, folder, git, hook, put, repo, shell, tells } from "./gate-project.ts";

type Result = { code: number; out: string; err: string };

const nothing = (r: Result) => {
  expect({ code: r.code, printed: r.out + r.err }).toEqual({ code: 0, printed: "" });
};

const shown = (root: string) => realpathSync.native(root).replaceAll("\\", "/");

const unchecked = (root: string) => `Scriptorium: the files that command changed in ${shown(root)} were not checked: `;

const refusal = (root: string, file: string) => {
  const text = gateFile(root, file);
  if (!text) throw new Error("expected a refusal for " + file);
  return text.replace(/^\[format \d+\] /, "");
};

const STOP = "Stop writing code now and leave the files as they are. Do first what each line asks: a spec or a request is shown to the owner and waits for the approval, and only the owner approves. If the owner or another session changed a file, leave it and go on.";

const refusalBlock = (folderPath: string, lines: string[]) => `Scriptorium: the gate refuses these changes. A shell command made them in ${folderPath}:\n${lines.join("\n")}\n\n${STOP}\n`;

const commitWithDate = (root: string, date: string) => {
  const old = process.env.GIT_COMMITTER_DATE;
  process.env.GIT_COMMITTER_DATE = date;
  try {
    git(root, "commit", "-q", "-m", "ahead");
  } finally {
    if (old === undefined) delete process.env.GIT_COMMITTER_DATE;
    else process.env.GIT_COMMITTER_DATE = old;
  }
};

// covers: chain/FRD-04/EX-30
test("EX-30: a shell command writes and commits an unnamed file: tells it once", () => {
  const P = repo(chain(5));
  const r = shell(P, () => {
    put(P, { "src/a.ts": "a\n" });
    git(P, "add", "src/a.ts");
    git(P, "commit", "-q", "-m", "a");
  });
  expect(tells(r, "src/a.ts")).toBe(true);
  const line = "src/a.ts: no approved spec names it in its Files table";
  expect(r.err.split(line).length - 1).toBe(1);
}, 120000);

// covers: chain/FRD-04/EX-77
test("EX-77: a commit made while the hook looks is still told", () => {
  const P = repo(chain(5));
  Bun.sleepSync(1700);
  const start = Date.now();
  put(P, { "src/a.ts": "a\n" });
  git(P, "add", "src/a.ts");
  commitWithDate(P, `${Math.floor(Date.now() / 1000) + 60} +0000`);
  const duration_ms = Date.now() - start;
  const r = hook("hook-shell.ts", { session_id: "s", cwd: P, tool_name: "Bash", tool_input: { command: "x" }, duration_ms });
  expect(tells(r, "src/a.ts")).toBe(true);
}, 120000);

// covers: chain/FRD-04/EX-78
test("EX-78: an old change committed on its branch and left on the default branch tells nothing", () => {
  const P = repo(chain(5, { "src/a.ts": "main\n" }));
  git(P, "checkout", "-q", "-b", "mine");
  put(P, { "src/a.ts": "changed\n" });
  nothing(
    shell(P, () => {
      git(P, "add", "src/a.ts");
      git(P, "commit", "-q", "-m", "mine");
      git(P, "checkout", "-q", "main");
    }),
  );
}, 120000);

// covers: chain/FRD-04/EX-40
test("EX-40: moving an old file from outside the project into it tells it", () => {
  const P = repo(chain(5));
  mkdirSync(join(P, "src"));
  const source = join(folder(), "old.txt");
  writeFileSync(source, "a\n");
  utimesSync(source, new Date(0), new Date(0));
  const r = shell(P, () => renameSync(source, join(P, "src", "a.ts")));
  expect(tells(r, "src/a.ts")).toBe(true);
}, 120000);

// covers: chain/FRD-04/EX-54
test("EX-54: moving an old folder from outside the project into it tells each file", () => {
  const P = repo(chain(5));
  mkdirSync(join(P, "src"));
  const source = join(folder(), "drafts");
  mkdirSync(source);
  writeFileSync(join(source, "a.ts"), "a\n");
  const monthAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  utimesSync(join(source, "a.ts"), monthAgo, monthAgo);
  const r = shell(P, () => renameSync(source, join(P, "src", "drafts")));
  expect(tells(r, "src/drafts/a.ts")).toBe(true);
}, 120000);

// covers: chain/FRD-04/EX-41
test("EX-41: switches, merges, rebases, cherry-picks, resets and pulls of a branch tell nothing", () => {
  const P = repo(chain(5, { "src/a.ts": "base\n" }));
  git(P, "checkout", "-q", "-b", "side");
  put(P, { "src/a.ts": "side\n" });
  git(P, "add", "-A");
  git(P, "commit", "-q", "-m", "side");
  const sideCommit = git(P, "rev-parse", "side").trim();
  git(P, "checkout", "-q", "main");
  put(P, { "other.txt": "later\n" });
  git(P, "add", "-A");
  git(P, "commit", "-q", "-m", "later");
  const operations = [
    ["checkout", "-q", "side"],
    ["merge", "-q", "--no-edit", "side"],
    ["rebase", "-q", "side"],
    ["cherry-pick", sideCommit],
    ["reset", "-q", "--hard", "side"],
    ["pull", "-q", "--no-rebase", "--no-edit", ".", "side"],
  ];
  for (const [i, operation] of operations.entries()) {
    git(P, "checkout", "-q", "main");
    git(P, "checkout", "-q", "-b", "try-" + (i + 1));
    nothing(shell(P, () => git(P, ...operation)));
  }
}, 120000);

// covers: chain/FRD-04/EX-67
test("EX-67: a squashed merge that leaves src/a.ts uncommitted tells it", () => {
  const P = repo(chain(5, { "src/a.ts": "base\n" }));
  git(P, "checkout", "-q", "-b", "side");
  put(P, { "src/a.ts": "side\n" });
  git(P, "add", "-A");
  git(P, "commit", "-q", "-m", "side");
  git(P, "checkout", "-q", "main");
  put(P, { "other.txt": "later\n" });
  git(P, "add", "-A");
  git(P, "commit", "-q", "-m", "later");
  git(P, "checkout", "-q", "-b", "try");
  const r = shell(P, () => git(P, "merge", "-q", "--squash", "side"));
  expect(tells(r, "src/a.ts")).toBe(true);
}, 120000);

// covers: chain/FRD-04/EX-55
test("EX-55: popping a stash of src/a.ts tells it", () => {
  const P = repo(chain(5, { "src/a.ts": "base\n" }));
  put(P, { "src/a.ts": "stashed\n" });
  git(P, "stash", "push", "-q");
  const r = shell(P, () => git(P, "stash", "pop", "-q"));
  expect(tells(r, "src/a.ts")).toBe(true);
}, 120000);

// covers: chain/FRD-04/EX-42
test("EX-42: writing src/a.ts during an unfinished merge tells nothing", () => {
  const P = repo(chain(5, { "src/a.ts": "base\n" }));
  git(P, "checkout", "-q", "-b", "other");
  put(P, { "src/a.ts": "other\n" });
  git(P, "add", "-A");
  git(P, "commit", "-q", "-m", "other");
  git(P, "checkout", "-q", "main");
  put(P, { "src/a.ts": "main\n" });
  git(P, "add", "-A");
  git(P, "commit", "-q", "-m", "main");
  try {
    git(P, "merge", "other");
  } catch {
    // the expected conflict stops the merge
  }
  nothing(shell(P, () => put(P, { "src/a.ts": "resolved\n" })));
}, 120000);

// covers: chain/FRD-04/EX-38
test("EX-38: a broken repository is told as not checked, and one bad folder does not hide the others", () => {
  const P = repo(chain(5));
  put(P, { ".git/HEAD": "nonsense" });
  const r = shell(P, () => put(P, { "src/a.ts": "a\n" }));
  expect(r.code).toBe(2);
  expect(r.out).toBe("");
  const lines = r.err.trimEnd().split("\n");
  expect(lines).toHaveLength(1);
  expect(lines[0]!.startsWith(unchecked(P))).toBe(true);
  expect(lines[0]).toContain("not a git repository");

  const Q = repo(chain(5));
  put(Q, { "bad/.git": "nonsense" });
  const bad = shell(Q, () => put(Q, { "bad/a.ts": "bad\n", "src/a.ts": "a\n" }));
  expect(bad.code).toBe(2);
  expect(bad.out).toBe("");
  const header = bad.err.split("\n\n")[0]!;
  expect(header.split("\n")).toHaveLength(1);
  expect(header.startsWith(unchecked(Q))).toBe(true);
  expect(bad.err).toBe(header + "\n\n" + refusalBlock(shown(Q), [refusal(Q, "src/a.ts")]));
}, 120000);

// covers: chain/FRD-04/EX-63
test("EX-63: a broken repository with no docs/PRODUCT.md tells nothing", () => {
  const files = chain(5);
  delete files["docs/PRODUCT.md"];
  const P = repo(files);
  put(P, { ".git/HEAD": "nonsense" });
  nothing(shell(P, () => put(P, { "src/a.ts": "a\n" })));
}, 120000);

// covers: chain/FRD-04/EX-60
test("EX-60: a format 5 project in no repository tells nothing", () => {
  const P = folder();
  put(P, chain(5));
  nothing(shell(P, () => put(P, { "src/b.ts": "b\n" })));
}, 120000);

// covers: chain/FRD-04/EX-68
test("EX-68: an unreadable configuration says nothing for documents and fails the code command", () => {
  const P = repo(chain(5));
  put(P, { ".scriptorium/config.json": "{" });
  nothing(shell(P, () => put(P, { "docs/x.md": "x\n" })));
  const r = shell(P, () => put(P, { "src/a.ts": "a\n" }));
  expect(r.code).toBe(2);
  expect(r.out).toBe("");
  const lines = r.err.trimEnd().split("\n");
  expect(lines).toHaveLength(1);
  expect(lines[0]!.startsWith(unchecked(P))).toBe(true);
  expect(lines[0]).toContain(".scriptorium/config.json: not valid JSON");
}, 120000);

// covers: chain/FRD-04/EX-64
test("EX-64: input that cannot be parsed fails only where the folder counts", () => {
  const P = repo(chain(5));
  const r = hook("hook-shell.ts", "{", { cwd: P });
  expect(r.code).toBe(2);
  expect(r.out).toBe("");
  const lines = r.err.trimEnd().split("\n");
  expect(lines).toHaveLength(1);
  expect(lines[0]!.startsWith(unchecked(P))).toBe(true);

  const one = repo(chain(1));
  nothing(hook("hook-shell.ts", "{", { cwd: one }));
  const noProject = repo({ "README.md": "x\n" });
  nothing(hook("hook-shell.ts", "{", { cwd: noProject }));
  const noRepo = folder();
  nothing(hook("hook-shell.ts", "{", { cwd: noRepo }));
}, 120000);
