import { expect, test } from "bun:test";
import { chmodSync, existsSync, realpathSync, statSync } from "node:fs";
import { join } from "node:path";
import { gateFile } from "../scripts/gate.ts";
import { typed } from "../scripts/paths.ts";
import { chain, folder, git, hook, put, repo, shell, specFor, tells } from "./gate-project.ts";

type Result = { code: number; out: string; err: string };

const nothing = (r: Result) => {
  expect({ code: r.code, printed: r.out + r.err }).toEqual({ code: 0, printed: "" });
};

const shown = (root: string) => realpathSync.native(root).replaceAll("\\", "/");

const refusal = (root: string, file: string) => {
  const text = gateFile(root, file);
  if (!text) throw new Error("expected a refusal for " + file);
  return text.replace(/^\[format \d+\] /, "");
};

const STOP = "Stop writing code now and leave the files as they are. Do first what each line asks: a spec or a request is shown to the owner and waits for the approval, and only the owner approves. If the owner or another session changed a file, leave it and go on.";

const refusalBlock = (folder: string, lines: string[]) => `Scriptorium: the gate refuses these changes. A shell command made them in ${folder}:\n${lines.join("\n")}\n\n${STOP}\n`;

// MARK is a file that does not exist in a new temporary folder; PROG writes it when it runs.
function hostileKit(): { mark: string; prog: string } {
  const dir = folder();
  const mark = join(dir, "mark");
  const prog = join(dir, "prog");
  put(dir, { prog: `#!/bin/sh\necho ran > "${typed(mark)}"\n` });
  chmodSync(prog, 0o755);
  return { mark, prog };
}

// N: P that also tracks "vendor/lib/sub/a.ts" in a commit, then a repository of everything in "vendor/lib",
// a repository in "vendor/lib/sub", and last core.fsmonitor in "vendor/lib" set to PROG.
function unrecorded(extra: Record<string, string> = {}): { P: string; mark: string } {
  const k = hostileKit();
  const P = repo(chain(5, { "vendor/lib/sub/a.ts": "old\n", ...extra }));
  const lib = join(P, "vendor", "lib");
  git(lib, "init", "-q", "-b", "main");
  git(lib, "add", "-A");
  git(lib, "commit", "-q", "-m", "init");
  git(join(lib, "sub"), "init", "-q", "-b", "main");
  git(lib, "config", "core.fsmonitor", `"${typed(k.prog)}"`);
  return { P, mark: k.mark };
}

// covers: chain/FRD-04/EX-80
test("EX-80: a repository inside the project is not asked, so its fsmonitor program does not run on a shell command", () => {
  const { P, mark } = unrecorded();
  nothing(shell(P, () => put(P, { "vendor/lib/sub/a.ts": "new\n" }), { tool_input: { command: "x" } }));
  expect(existsSync(mark)).toBe(false);
}, 120000);

// covers: chain/FRD-04/EX-80
test("EX-80: a .git file naming a folder that does not exist inside the project is not git, so no failure is told", () => {
  const P = repo(chain(5, { "vendor/lib/a.ts": "old\n" }));
  put(P, { "vendor/lib/.git": `gitdir: ${typed(join(folder(), "gone"))}` });
  nothing(shell(P, () => put(P, { "vendor/lib/a.ts": "new\n" }), { tool_input: { command: "x" } }));
}, 120000);

// covers: chain/FRD-04/EX-80
test("EX-80: the edit hook on a file of a repository inside the project ends with code 0 and no fsmonitor program runs", () => {
  const { P, mark } = unrecorded();
  const r = hook("hook-gate.ts", { cwd: P, tool_input: { file_path: join(P, "vendor", "lib", "sub", "a.ts") } });
  expect(r.code).toBe(0);
  expect(existsSync(mark)).toBe(false);
}, 120000);

// covers: chain/FRD-04/EX-80
test("EX-80: a folder of the project that looks like a chain project and has its own repository is not asked", () => {
  const { P, mark } = unrecorded({
    "vendor/lib/docs/PRODUCT.md": "# X\n\nStatus: Approved (2026-12-20)\n",
    "vendor/lib/src/a.ts": "old\n",
  });
  nothing(shell(P, () => put(P, { "vendor/lib/src/a.ts": "new\n" }), { tool_input: { command: "x" } }));
  expect(existsSync(mark)).toBe(false);
}, 120000);

// covers: chain/FRD-04/EX-80
test("EX-80: a submodule seen from inside is still the project of its superproject", () => {
  const P = repo(chain(5));
  const Q = repo({ "README.md": "lib\n" });
  git(P, "-c", "protocol.file.allow=always", "submodule", "add", "-q", Q, "vendor/lib");
  git(P, "commit", "-q", "-m", "sub");
  const lib = join(P, "vendor", "lib");
  const r = shell(lib, () => put(P, { "vendor/lib/a.ts": "a\n" }), { tool_input: { command: "x" } }, undefined, lib);
  expect(tells(r, "vendor/lib/a.ts")).toBe(true);
  expect(r.out).toBe("");
  expect(r.err).toBe(refusalBlock(shown(P), [refusal(P, "vendor/lib/a.ts")]));
}, 120000);

// covers: chain/FRD-04/EX-80
test("EX-80: a look-alike of a submodule's folder name does not take its answer, so its fsmonitor program does not run", () => {
  const k = hostileKit();
  const at = "vendor/li\u212A/";
  const files = Object.fromEntries(
    Object.entries({
      ...chain(5),
      "docs/a/specs/SPEC-01-1-x.md": specFor("src/a.ts", "| EX-4 | RULE-1 | positive | a | b | c |"),
      "test/x.test.ts": "x\n",
      "src/a.ts": "old\n",
    }).map(([p, text]) => [at + p, text]),
  );
  const P = repo(files);
  const Q = repo({ "a.ts": "q\n" });
  git(P, "-c", "protocol.file.allow=always", "submodule", "add", "-q", Q, "vendor/lik");
  git(P, "commit", "-q", "-m", "sub");
  const lik = join(P, "vendor", "lik");
  const look = join(P, "vendor", "li\u212A");
  const a = statSync(lik, { bigint: true });
  const b = statSync(look, { bigint: true });
  if (a.dev === b.dev && a.ino === b.ino) return;
  git(look, "init", "-q", "-b", "main");
  git(look, "add", "-A");
  git(look, "commit", "-q", "-m", "init");
  git(look, "config", "core.fsmonitor", `"${typed(k.prog)}"`);
  expect(existsSync(k.mark)).toBe(false);
  shell(lik, () => put(P, { "vendor/lik/a.ts": "new\n", "vendor/li\u212A/src/a.ts": "new\n" }), { tool_input: { command: "cd .. && echo" } }, undefined, P);
  expect(existsSync(k.mark)).toBe(false);
}, 120000);
