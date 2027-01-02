import { expect, test } from "bun:test";
import { chmodSync, existsSync, mkdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { join } from "node:path";
import { samePath, typed } from "../scripts/paths.ts";
import { changedSince, sharesRepository } from "../src/shell/index.ts";
import { folder, git, put, repo } from "./gate-project.ts";

function mk(files: Record<string, string> = { "a.ts": "x" }): string {
  return repo(files);
}

type Kit = { mark: string; prog: string };

function kit(): Kit {
  const dir = folder();
  const mark = join(dir, "mark");
  const prog = join(dir, "prog");
  put(dir, { prog: `#!/bin/sh\necho ran > "${typed(mark)}"\n` });
  chmodSync(prog, 0o755);
  return { mark, prog };
}

function hostile(D: string, k: Kit, attributes = true): void {
  const prog = `"${typed(k.prog)}"`;
  git(D, "config", "core.fsmonitor", prog);
  git(D, "config", "filter.x.clean", prog);
  git(D, "config", "filter.x.smudge", prog);
  if (attributes) put(D, { ".gitattributes": "* filter=x\n" });
}

function worktreeNames(P: string): string[] {
  return git(P, "worktree", "list", "--porcelain")
    .split(/\r?\n/)
    .filter((line) => line.startsWith("worktree "))
    .map((line) => samePath(line.slice("worktree ".length)));
}

// covers: chain/TP-04/B-9
test("case 1: true for the project, its folders, linked worktrees, submodules, sparse checkout and a submodule seen from its linked worktree", () => {
  const k = kit();
  const Q = mk();

  const P = mk();
  put(P, { "src/keep.txt": "x\n" });
  expect(sharesRepository(P, P), "(P, P)").toBe(true);
  expect(sharesRepository(P, join(P, "src")), "(P, P/src)").toBe(true);
  expect(sharesRepository(P, join(P, "gone")), "(P, P/gone)").toBe(true);

  const W = join(folder(), "W");
  git(P, "worktree", "add", "-q", W);
  expect(sharesRepository(W, P), "(W, P)").toBe(true);
  expect(sharesRepository(P, W), "(P, W)").toBe(true);

  const PSub = mk();
  git(PSub, "-c", "protocol.file.allow=always", "submodule", "add", "-q", Q, "vendor/lib");
  git(PSub, "commit", "-q", "-m", "sub");
  expect(sharesRepository(join(PSub, "vendor/lib"), PSub), "(P/vendor/lib, P)").toBe(true);

  const PWorktree = mk();
  const WSub = join(folder(), "W");
  git(PWorktree, "worktree", "add", "-q", WSub);
  git(WSub, "-c", "protocol.file.allow=always", "submodule", "add", "-q", Q, "vendor/lib");
  git(WSub, "commit", "-q", "-m", "sub");
  expect(sharesRepository(join(WSub, "vendor/lib"), PWorktree), "(W/vendor/lib, P)").toBe(true);

  const PSparse = mk();
  git(PSparse, "-c", "protocol.file.allow=always", "submodule", "add", "-q", Q, "vendor/lib");
  git(PSparse, "commit", "-q", "-m", "sub");
  const sparseLib = join(PSparse, "vendor/lib");
  git(sparseLib, "sparse-checkout", "set", "docs");
  expect(sharesRepository(sparseLib, PSparse), "(submodule with sparse checkout, P)").toBe(true);

  const X = join(folder(), "X");
  git(sparseLib, "worktree", "add", "-q", X);
  expect(sharesRepository(sparseLib, X), "(vendor/lib, X)").toBe(true);

  expect(existsSync(k.mark)).toBe(false);
}, 180000);

// covers: chain/TP-04/B-9
test("case 2: false for another repository, a repository inside the project, and copies of a .git file", () => {
  const k = kit();
  const P = mk();
  const Q = mk();

  expect(sharesRepository(Q, P), "(Q, P)").toBe(false);

  put(P, { "evil/a.ts": "x\n" });
  const evil = join(P, "evil");
  git(evil, "init", "-q", "-b", "main");
  expect(sharesRepository(evil, P), "(P/evil, P)").toBe(false);

  put(P, { "copy/.git": "gitdir: ../.git\n" });
  expect(sharesRepository(join(P, "copy"), P), "(P/copy, P)").toBe(false);

  const W = join(folder(), "W");
  git(P, "worktree", "add", "-q", W);
  put(P, { "twin/.git": readFileSync(join(W, ".git"), "utf8") });
  expect(sharesRepository(join(P, "twin"), P), "(P/twin, P)").toBe(false);

  git(P, "clone", "-q", Q, "nested");
  git(P, "-c", "protocol.file.allow=always", "submodule", "add", "-q", Q, "nested");
  git(P, "commit", "-q", "-m", "nested");
  expect(existsSync(join(P, "nested", ".git", "HEAD")), "nested keeps a .git folder").toBe(true);
  expect(sharesRepository(join(P, "nested"), P), "(P/nested, P)").toBe(false);

  put(P, {
    "fake/.git/HEAD": "ref: refs/heads/main\n",
    "fake/.git/commondir": typed(join(P, ".git")) + "\n",
  });
  expect(sharesRepository(join(P, "fake"), P), "(P/fake, P)").toBe(false);

  expect(existsSync(k.mark)).toBe(false);
}, 180000);

// covers: chain/TP-04/B-9
test("case 3: false when the project is in no repository, and throws when git fails in the project", () => {
  const k = kit();
  const P = mk();

  expect(sharesRepository(P, folder()), "(P, folder())").toBe(false);
  expect(existsSync(k.mark)).toBe(false);

  const D = folder();
  put(D, { ".git": `gitdir: ${typed(join(D, "missing"))}\n` });
  let errorD: unknown;
  try {
    sharesRepository(P, D);
  } catch (error) {
    errorD = error;
  }
  expect(errorD).toBeInstanceOf(Error);
  expect((errorD as Error).message.length).toBeGreaterThan(0);

  const R = mk();
  put(R, { ".git/HEAD": "nonsense" });
  let errorR: unknown;
  try {
    sharesRepository(P, R);
  } catch (error) {
    errorR = error;
  }
  expect(errorR).toBeInstanceOf(Error);
  expect((errorR as Error).message.length).toBeGreaterThan(0);

  expect(existsSync(k.mark)).toBe(false);
}, 120000);

// covers: chain/TP-04/B-9
test("case 4: false for a replaced worktree, both with git init and with only a .git file", () => {
  const k = kit();

  const P = mk();
  const W = join(folder(), "W");
  git(P, "worktree", "add", "-q", W);
  rmSync(W, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
  put(W, { "a.ts": "x\n" });
  git(W, "init", "-q", "-b", "main");
  hostile(W, k);
  expect(worktreeNames(P)).toContain(samePath(W));
  expect(sharesRepository(W, P), "(replaced W, P)").toBe(false);
  expect(existsSync(k.mark)).toBe(false);

  const P2 = mk();
  const Q = mk();
  const W2 = join(folder(), "W2");
  git(P2, "worktree", "add", "-q", W2);
  rmSync(W2, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
  put(W2, { ".git": `gitdir: ${typed(join(Q, ".git"))}\n` });
  expect(worktreeNames(P2)).toContain(samePath(W2));
  expect(sharesRepository(W2, P2), "(replaced W with Q's .git, P)").toBe(false);
  expect(existsSync(k.mark)).toBe(false);
}, 120000);

// covers: chain/TP-04/B-9
test("case 5: nothing runs in another repository", () => {
  const k = kit();
  const P = mk();
  put(P, { "evil/a.ts": "x\n" });
  const evil = join(P, "evil");
  git(evil, "init", "-q", "-b", "main");
  hostile(evil, k);
  expect(sharesRepository(evil, P), "(P/evil, P)").toBe(false);
  expect(existsSync(k.mark)).toBe(false);
}, 120000);

// covers: chain/TP-04/B-9
test("case 6: status runs nothing in a submodule of the index", () => {
  const k = kit();
  const P = mk();
  put(P, { "sub/a.ts": "x\n" });
  const sub = join(P, "sub");
  git(sub, "init", "-q", "-b", "main");
  git(sub, "add", "-A");
  git(sub, "commit", "-q", "-m", "init");
  git(P, "add", "sub");
  git(P, "commit", "-q", "-m", "sub");
  hostile(sub, k, false);
  put(sub, { "a.ts": "changed\n" });
  const result = changedSince(P, Date.now() - 60000, Date.now(), []);
  expect(Array.isArray(result)).toBe(true);
  expect(existsSync(k.mark)).toBe(false);
}, 120000);

// covers: chain/TP-04/B-9
test("case 7: false for a look-alike folder name", () => {
  const k = kit();
  const base = folder();
  const kitFolder = join(base, "kit");
  const P = kitFolder;
  put(P, { "a.ts": "x\n" });
  git(P, "init", "-q", "-b", "main");
  git(P, "add", "-A");
  git(P, "commit", "-q", "-m", "init");

  const W = join(folder(), "W");
  git(P, "worktree", "add", "-q", W);

  const K = join(base, "\u212Ait");
  if (!existsSync(K)) mkdirSync(K);
  const kitStat = statSync(kitFolder, { bigint: true });
  const kStat = statSync(K, { bigint: true });
  if (kStat.dev === kitStat.dev && kStat.ino === kitStat.ino) return;

  git(K, "init", "-q", "-b", "main");
  hostile(K, k);

  expect(sharesRepository(K, P), "(K, P)").toBe(false);
  expect(sharesRepository(K, W), "(K, W)").toBe(false);
  expect(existsSync(k.mark)).toBe(false);
}, 120000);
