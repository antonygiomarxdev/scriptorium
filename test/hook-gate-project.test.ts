import { expect, test } from "bun:test";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { chain, folder, git, hook, put, repo, specFor } from "./gate-project.ts";

type Result = { code: number; out: string; err: string };

const allowed = (r: Result) => {
  expect({ code: r.code, printed: r.out + r.err }).toEqual({ code: 0, printed: "" });
};

const refused = (r: Result, path: string) => {
  expect(r.code).toBe(2);
  expect(r.err).toContain(path + ": no approved spec names it in its Files table");
};

// covers: chain/FRD-04/EX-46
test("EX-46: a file is refused from its own project root from any session folder", () => {
  const P = repo(chain(5));
  mkdirSync(join(P, "src"), { recursive: true });
  const file = join(P, "src", "b.ts");
  for (const cwd of [join(P, "src"), join(P, "docs"), P]) refused(hook("hook-gate.ts", { cwd, tool_input: { file_path: file } }), "src/b.ts");
  refused(hook("hook-gate.ts", { cwd: join(P, "src"), tool_input: { file_path: "b.ts" } }), "src/b.ts");
}, 60000);

// covers: chain/FRD-04/EX-65
test("EX-65: an approved spec naming the file and covering its rows lets the edit go ahead", () => {
  const P = repo(
    chain(5, {
      "test/a.test.ts": "// cov" + "ers: a/FRD-01/EX-4\n",
      "docs/a/specs/SPEC-01-1-x.md": specFor("src/a.ts", "| EX-4 | RULE-1 | positive | a | b | c |"),
    }),
  );
  mkdirSync(join(P, "src"), { recursive: true });
  allowed(hook("hook-gate.ts", { cwd: join(P, "src"), tool_input: { file_path: join(P, "src", "a.ts") } }));
}, 60000);

// covers: chain/FRD-04/EX-47
test("EX-47: a file is judged by its own project, not the session folder's", () => {
  const P = repo(chain(5, { "docs/a/specs/SPEC-01-1-ok.md": specFor("src/ok.ts") }));
  const Q = repo(chain(5, { "docs/a/specs/SPEC-01-1-b.md": specFor("src/b.ts") }));
  refused(hook("hook-gate.ts", { cwd: Q, tool_input: { file_path: join(P, "src", "b.ts") } }), "src/b.ts");
  allowed(hook("hook-gate.ts", { cwd: Q, tool_input: { file_path: join(P, "src", "ok.ts") } }));
  refused(hook("hook-gate.ts", { cwd: folder(), tool_input: { file_path: join(P, "src", "b.ts") } }), "src/b.ts");
}, 60000);

// covers: chain/FRD-04/EX-48
test("EX-48: a nested folder with its own PRODUCT is judged by the outer project", () => {
  const P = repo(
    chain(5, {
      "examples/larder/docs/PRODUCT.md": "# X\n\nStatus: Approved (2026-12-20)\n",
      "docs/a/specs/SPEC-01-1-ok.md": specFor("examples/larder/src/ok.ts"),
    }),
  );
  for (const cwd of [P, join(P, "examples", "larder")]) {
    refused(hook("hook-gate.ts", { cwd, tool_input: { file_path: join(P, "examples", "larder", "src", "x.ts") } }), "examples/larder/src/x.ts");
    refused(hook("hook-gate.ts", { cwd, tool_input: { file_path: join(P, "examples", "larder", "docs", "PRD.md") } }), "examples/larder/docs/PRD.md");
    allowed(hook("hook-gate.ts", { cwd, tool_input: { file_path: join(P, "examples", "larder", "src", "ok.ts") } }));
  }
}, 60000);

// covers: chain/FRD-04/EX-59
test("EX-59: a project in no repository refuses a file no spec names", () => {
  const P = folder();
  put(P, chain(5));
  mkdirSync(join(P, "src"), { recursive: true });
  refused(hook("hook-gate.ts", { cwd: join(P, "src"), tool_input: { file_path: join(P, "src", "b.ts") } }), "src/b.ts");
}, 60000);

// covers: chain/FRD-04/EX-61
test("EX-61: a submodule without documents is judged by the outer project", () => {
  const LIB = repo({ "a.ts": "x" });
  const P = repo(chain(5));
  git(P, "-c", "protocol.file.allow=always", "submodule", "add", "-q", LIB, "vendor/lib");
  git(P, "clone", "-q", LIB, "vendor/two");
  git(P, "-c", "protocol.file.allow=always", "submodule", "add", "-q", LIB, "vendor/two");
  const lib = join(P, "vendor", "lib");
  for (const cwd of [P, lib]) {
    refused(hook("hook-gate.ts", { cwd, tool_input: { file_path: join(P, "vendor", "lib", "a.ts") } }), "vendor/lib/a.ts");
    refused(hook("hook-gate.ts", { cwd, tool_input: { file_path: join(P, "vendor", "two", "a.ts") } }), "vendor/two/a.ts");
  }
  put(P, { "vendor/lib/docs/PRODUCT.md": "# X\n\nStatus: Approved (2026-12-20)\n" });
  for (const cwd of [P, lib]) allowed(hook("hook-gate.ts", { cwd, tool_input: { file_path: join(P, "vendor", "lib", "docs", "x.md") } }));
}, 60000);

// covers: chain/FRD-04/EX-62
test("EX-62: a worktree or clone with no documents of its own belongs to no project", () => {
  const P = folder();
  put(P, { "r.txt": "x" });
  git(P, "init", "-q", "-b", "main");
  git(P, "add", "-A");
  git(P, "commit", "-q", "-m", "first");
  git(P, "branch", "old");
  put(P, chain(5));
  git(P, "add", "-A");
  git(P, "commit", "-q", "-m", "second");
  git(P, "worktree", "add", "-q", ".claude/worktrees/old", "old");
  allowed(hook("hook-gate.ts", { cwd: P, tool_input: { file_path: join(P, ".claude", "worktrees", "old", "src", "a.ts") } }));
  const LIB = repo({ "a.ts": "x" });
  mkdirSync(join(P, "tools"), { recursive: true });
  git(P, "clone", "-q", LIB, "tools/lib");
  const lib = join(P, "tools", "lib");
  for (const cwd of [P, lib]) allowed(hook("hook-gate.ts", { cwd, tool_input: { file_path: join(lib, "a.ts") } }));
}, 60000);

// covers: chain/FRD-04/EX-46
test("EX-46: a git error refuses, and a .git folder without HEAD is passed over", () => {
  const P = repo(chain(5));
  put(P, { "bad/.git": "nonsense", "bad/a.ts": "x" });
  mkdirSync(join(P, "none", ".git"), { recursive: true });
  put(P, { "none/a.ts": "x" });
  const bad = hook("hook-gate.ts", { cwd: P, tool_input: { file_path: join(P, "bad", "a.ts") } });
  expect(bad.code).toBe(2);
  expect(bad.err).toContain("Scriptorium gate hook failed: ");
  refused(hook("hook-gate.ts", { cwd: P, tool_input: { file_path: join(P, "none", "a.ts") } }), "none/a.ts");
}, 60000);
