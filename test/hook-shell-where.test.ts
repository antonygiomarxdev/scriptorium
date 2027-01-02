import { expect, test } from "bun:test";
import { chmodSync, existsSync, readFileSync, realpathSync, rmSync } from "node:fs";
import { join } from "node:path";
import { gateFile } from "../scripts/gate.ts";
import { typed } from "../scripts/paths.ts";
import { chain, folder, git, hook, put, repo, shell, specFor, tells } from "./gate-project.ts";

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

const refusalBlock = (folder: string, lines: string[]) => `Scriptorium: the gate refuses these changes. A shell command made them in ${folder}:\n${lines.join("\n")}\n\n${STOP}\n`;

const under = (prefix: string, files: Record<string, string>) => Object.fromEntries(Object.entries(files).map(([p, text]) => [prefix + "/" + p, text]));

const withWorktree = () => {
  const P = repo(chain(5, { ".gitignore": ".claude/\n" }));
  git(P, "worktree", "add", "-q", ".claude/worktrees/w");
  const W = join(P, ".claude", "worktrees", "w");
  put(P, { "docs/a/specs/SPEC-01-1-a.md": specFor("src/a.ts") });
  return { P, W };
};

const V = () =>
  repo(
    chain(5, {
      "package.json": '{"name":"x","version":"1.0.0"}\n',
      "CHANGELOG.md": "# Changelog\n\n1.0.0\n",
      ".claude-plugin/plugin.json": '{"version":"1.0.0"}\n',
      "src/old.ts": "old\n",
      ".changeset/x.md": "---\n---\n",
    }),
  );

const bump = (root: string) => {
  put(root, {
    "package.json": '{"name":"x","version":"1.0.1"}\n',
    "CHANGELOG.md": "# Changelog\n\n1.0.1\n",
    ".claude-plugin/plugin.json": '{"version":"1.0.1"}\n',
  });
  rmSync(join(root, ".changeset", "x.md"));
};

type Kit = { mark: string; prog: string };

function hostileKit(): Kit {
  const dir = folder();
  const mark = join(dir, "mark");
  const prog = join(dir, "prog");
  put(dir, { prog: `#!/bin/sh\necho ran > "${typed(mark)}"\n` });
  chmodSync(prog, 0o755);
  return { mark, prog };
}

function hostileRepo(parent: string, k: Kit): string {
  const evil = join(parent, "evil");
  put(parent, { "evil/a.ts": "a\n" });
  git(evil, "init", "-q", "-b", "main");
  git(evil, "add", "-A");
  git(evil, "commit", "-q", "-m", "init");
  git(evil, "config", "core.fsmonitor", `"${typed(k.prog)}"`);
  return evil;
}

// covers: chain/FRD-04/EX-33
// covers: chain/FRD-04/EX-34
test("EX-33, EX-34: the worktrees the command names are looked at, and a path built from a variable is not", () => {
  const { P, W } = withWorktree();
  const commands = [
    ["cd .claude/worktrees/w && echo x > src/a.ts", W],
    [`echo x > "${W}/src/a.ts"`, W],
    ["echo x > .claude\\worktrees\\w\\src\\a.ts", W],
  ] as const;
  for (const [command, worktree] of commands) {
    const r = shell(P, () => put(W, { "src/a.ts": "a\n" }), { tool_input: { command } });
    expect(tells(r, "src/a.ts")).toBe(true);
    expect(r.out).toBe("");
    expect(r.err.split("\n")[0]!.endsWith(`made them in ${shown(worktree)}:`)).toBe(true);
  }

  git(P, "worktree", "add", "-q", "-b", "my-w", ".claude/worktrees/my w");
  const W2 = join(P, ".claude", "worktrees", "my w");
  const spaced = shell(P, () => put(W2, { "src/a.ts": "a\n" }), { tool_input: { command: "echo x > .claude/worktrees/my\\ w/src/a.ts" } });
  expect(tells(spaced, "src/a.ts")).toBe(true);
  expect(spaced.out).toBe("");
  expect(spaced.err.split("\n")[0]!.endsWith(`made them in ${shown(W2)}:`)).toBe(true);

  nothing(shell(P, () => put(W, { "src/a.ts": "a\n" }), { tool_input: { command: "cd $W && echo x > src/a.ts" } }));
}, 120000);

// covers: chain/FRD-04/EX-72
test("EX-72: a worktree whose git fails is told first, and two worktrees of one project give one block", () => {
  const { P, W } = withWorktree();
  put(P, { ".git/worktrees/w/HEAD": "nonsense" });
  const failed = shell(P, () => put(P, { "src/b.ts": "b\n" }), { tool_input: { command: "ls .claude/worktrees/w" } });
  expect(failed.code).toBe(2);
  expect(failed.out).toBe("");
  const lines = failed.err.split("\n");
  expect(lines[0]!.startsWith(unchecked(W))).toBe(true);
  expect(tells(failed, "src/b.ts")).toBe(true);
  expect(failed.err).toBe(lines[0] + "\n\n" + refusalBlock(shown(P), [refusal(P, "src/b.ts")]));

  const P2 = repo(chain(5));
  const sub = repo({ "README.md": "lib\n" });
  git(P2, "-c", "protocol.file.allow=always", "submodule", "add", "-q", sub, "vendor/lib");
  git(P2, "commit", "-q", "-m", "sub");
  const r = shell(
    P2,
    () =>
      put(P2, {
        "src/b.ts": "b\n",
        "vendor/lib/a.ts": "a\n",
      }),
    { tool_input: { command: "cd vendor/lib && make" } },
  );
  expect(r.code).toBe(2);
  expect(r.out).toBe("");
  expect(r.err).toBe(refusalBlock(shown(P2), [refusal(P2, "src/b.ts"), refusal(P2, "vendor/lib/a.ts")]));
}, 120000);

// covers: chain/FRD-04/EX-31
// covers: chain/FRD-04/EX-66
test("EX-31, EX-66: a version bump is left alone, and a bump that deletes more is not a bump", () => {
  const P = V();
  nothing(shell(P, () => bump(P)));

  const committed = V();
  nothing(
    shell(committed, () => {
      bump(committed);
      git(committed, "add", "-A");
      git(committed, "commit", "-q", "-m", "bump");
    }),
  );

  const extra = V();
  const bad = shell(extra, () => {
    bump(extra);
    rmSync(join(extra, "src", "old.ts"));
    git(extra, "add", "-A");
    git(extra, "commit", "-q", "-m", "bump");
  });
  expect(tells(bad, "package.json")).toBe(true);

  const one = V();
  const alone = shell(one, () => put(one, { "package.json": '{"name":"x","version":"2.0.0"}\n' }));
  expect(tells(alone, "package.json")).toBe(true);
}, 120000);

// covers: chain/FRD-04/EX-56
test("EX-56: older changes are not judged with the version bump", () => {
  const P = V();
  put(P, { "docs/requests/REQ-9-x.md": "# REQ-9: x\n" });
  rmSync(join(P, "src", "old.ts"));
  nothing(shell(P, () => bump(P)));
}, 120000);

// covers: chain/FRD-04/EX-74
test("EX-74: two commands make one version bump, only at the exact place in the project", () => {
  const P = V();
  put(P, { "package.json": '{"name":"x","version":"1.0.1"}\n', "CHANGELOG.md": "# Changelog\n\n1.0.1\n" });
  rmSync(join(P, ".changeset", "x.md"));
  nothing(shell(P, () => put(P, { ".claude-plugin/plugin.json": '{"version":"1.0.1"}\n' })));

  const R = repo(
    under(
      "app",
      chain(5, {
        "package.json": '{"name":"x","version":"1.0.0"}\n',
        "CHANGELOG.md": "# Changelog\n\n1.0.0\n",
        ".claude-plugin/plugin.json": '{"version":"1.0.0"}\n',
        "src/old.ts": "old\n",
        ".changeset/x.md": "---\n---\n",
      }),
    ),
  );
  put(R, {
    "app/package.json": '{"name":"x","version":"1.0.1"}\n',
    "app/CHANGELOG.md": "# Changelog\n\n1.0.1\n",
    "app/sub/package.json": '{"name":"sub","version":"1.0.0"}\n',
  });
  rmSync(join(R, "app", ".changeset", "x.md"));
  nothing(shell(R, () => put(R, { "app/.claude-plugin/plugin.json": '{"version":"1.0.1"}\n' })));
}, 120000);

// covers: chain/FRD-04/EX-51
test("EX-51: hooks.json runs the shell check in the background when a shell command ends", () => {
  const cfg = JSON.parse(readFileSync(join(import.meta.dir, "..", "hooks", "hooks.json"), "utf8"));
  const shellHook = { type: "command", command: "bun", args: ["${CLAUDE_PLUGIN_ROOT}/scripts/hook-shell.ts"], asyncRewake: true };
  for (const event of ["PostToolUse", "PostToolUseFailure"]) {
    const found = cfg.hooks[event].filter((e: { matcher?: string }) => (e.matcher ?? "").split("|").sort().join("|") === "Bash|Monitor|PowerShell");
    expect(found).toHaveLength(1);
    expect(found[0].hooks).toEqual([shellHook]);
  }
  const doc = cfg.hooks.PostToolUse.find((e: { hooks: { args?: string[] }[] }) => e.hooks.some((h) => h.args?.includes("${CLAUDE_PLUGIN_ROOT}/scripts/hook-doc-check.ts")));
  expect(doc).toBeDefined();
  expect(doc.matcher.split("|").sort()).toEqual(["Edit", "MultiEdit", "Write"]);
  expect(doc.hooks).toEqual([{ type: "command", command: "bun", args: ["${CLAUDE_PLUGIN_ROOT}/scripts/hook-doc-check.ts"] }]);
}, 120000);

// covers: chain/FRD-04/EX-79
test("EX-79: a path on a share is not looked at and costs no network call", () => {
  const P = repo(chain(5));
  const write = () => put(P, { "src/b.ts": "b\n" });
  const command = "echo x > //nohost1/repos/app/src/a.ts; echo '//nohost2/Button //nohost3/Icon' > src/b.ts";
  const t1 = Date.now();
  const r = shell(P, write, { tool_input: { command } });
  const withNames = Date.now() - t1;
  const t2 = Date.now();
  shell(P, write, { tool_input: { command: "x" } });
  const plain = Date.now() - t2;
  expect(tells(r, "src/b.ts")).toBe(true);
  expect(r.err).not.toContain("src/a.ts");
  expect(withNames - plain).toBeLessThanOrEqual(4000);
}, 120000);

// covers: chain/FRD-04/EX-80
test("EX-80: a repository inside the project is not read, so its fsmonitor program does not run", () => {
  const k = hostileKit();
  const P = repo(chain(5));
  hostileRepo(P, k);
  const r = shell(P, () => put(P, { "evil/b.ts": "b\n" }), { tool_input: { command: "ls evil/" } });
  nothing(r);
  expect(existsSync(k.mark)).toBe(false);
}, 120000);

// covers: chain/FRD-04/EX-81
test("EX-81: another project's repository is left to its own commit check", () => {
  const P = repo(chain(5));
  const Q = repo(chain(5));
  const command = `echo x > "${Q}/src/a.ts"`;
  nothing(shell(P, () => put(Q, { "src/a.ts": "a\n" }), { tool_input: { command } }));

  const r = shell(P, () => put(Q, { "src/a.ts": "a\n" }), { tool_input: { command } }, undefined, Q);
  expect(r.code).toBe(2);
  expect(r.out).toBe("");
  expect(r.err).toBe(refusalBlock(shown(Q), [refusal(Q, "src/a.ts")]));
  expect(tells(r, "src/a.ts")).toBe(true);

  const F = folder();
  nothing(shell(P, () => put(Q, { "src/a.ts": "a\n" }), { tool_input: { command } }, undefined, F));
}, 120000);

// covers: chain/FRD-04/EX-82
test("EX-82: more than 1,000 changed files in a worktree are not judged, and exactly 1,000 show ten and the rest", () => {
  const P = repo(chain(5));
  const many: Record<string, string> = {};
  for (let i = 1; i <= 1001; i++) many["gen/f" + String(i).padStart(4, "0") + ".ts"] = "x\n";
  const r = shell(P, () => put(P, many));
  expect(r.code).toBe(2);
  expect(r.out).toBe("");
  const line = `${unchecked(P)}more than 1,000 files changed`;
  expect(r.err).toBe(line + "\n");
  expect(r.err).not.toContain("gen/");

  const P2 = repo(chain(5));
  const thousand: Record<string, string> = {};
  for (let i = 1; i <= 1000; i++) thousand["gen/f" + String(i).padStart(4, "0") + ".ts"] = "x\n";
  const r2 = shell(P2, () => put(P2, thousand));
  const lines = Array.from({ length: 10 }, (_, i) => refusal(P2, "gen/f" + String(i + 1).padStart(4, "0") + ".ts"));
  expect(r2.code).toBe(2);
  expect(r2.out).toBe("");
  expect(r2.err).toBe(refusalBlock(shown(P2), [...lines, "and 990 more files"]));
  expect(r2.err.split("\n").filter((l) => l.includes("gen/"))).toHaveLength(10);
}, 180000);

// covers: chain/FRD-04/EX-72
test("EX-72 with another repository as cwd: a failure of the project is told and no fsmonitor program runs", () => {
  const k = hostileKit();
  const P = repo(chain(5));
  const evil = hostileRepo(P, k);
  put(P, { ".git/HEAD": "nonsense" });
  let failure = "";
  try {
    git(P, "rev-parse", "--git-common-dir");
  } catch (e) {
    failure = (e as Error).message.trim().replace(/\s*[\r\n]+\s*/g, " ");
  }
  const r = shell(evil, () => put(P, { "src/a.ts": "a\n" }), { tool_input: { command: "echo x > ../src/a.ts" } }, undefined, P);
  expect(r.code).toBe(2);
  expect(r.out).toBe("");
  expect(r.err).toBe(unchecked(P) + failure + "\n");
  expect(existsSync(k.mark)).toBe(false);
}, 120000);

// covers: chain/FRD-04/EX-64
test("EX-64: input that cannot be parsed in a read worktree is told although the project is format 1", () => {
  const P = repo(chain(1, { ".gitignore": ".claude/\n" }));
  git(P, "worktree", "add", "-q", ".claude/worktrees/w");
  const W = join(P, ".claude", "worktrees", "w");
  put(W, { ".scriptorium/config.json": JSON.stringify({ format: 2 }) });
  const r = hook("hook-shell.ts", "{", { cwd: W, project: P });
  expect(r.code).toBe(2);
  expect(r.out).toBe("");
  const lines = r.err.trimEnd().split("\n");
  expect(lines).toHaveLength(1);
  expect(lines[0]!.startsWith(unchecked(W))).toBe(true);
}, 120000);
