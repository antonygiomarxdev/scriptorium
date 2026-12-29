import { afterAll, expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import { appendFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, renameSync, rmSync, statSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { typed } from "../scripts/paths.ts";
import { changedSince, type Changes } from "../src/shell/index.ts";

const root = realpathSync.native(mkdtempSync(join(tmpdir(), "shell-changes-")));
afterAll(() => rmSync(root, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 }));

const BUMP_FILES = ["package.json", "CHANGELOG.md"];
const GIT_CONFIG = ["-c", "user.name=t", "-c", "user.email=t@example.com", "-c", "commit.gpgsign=false", "-c", "core.autocrlf=false"];
const GIT_NO_AUTO = ["-c", "user.name=t", "-c", "user.email=t@example.com", "-c", "commit.gpgsign=false"];

let count = 0;

function newDir(label: string): string {
  const dir = join(root, `${label}-${++count}`);
  mkdirSync(dir, { recursive: true });
  return dir;
}

function runGit(cwd: string, args: string[], config: string[] = GIT_CONFIG) {
  const r = spawnSync("git", [...config, ...args], { cwd, encoding: "utf8", maxBuffer: 2 ** 30 });
  return { status: r.status, stdout: r.stdout ?? "", stderr: r.stderr ?? "" };
}

function git(cwd: string, args: string[], config: string[] = GIT_CONFIG): string {
  const r = runGit(cwd, args, config);
  if (r.status !== 0) throw new Error(`git ${args.join(" ")} failed (${r.status}): ${r.stderr}`);
  return r.stdout;
}

function write(dir: string, rel: string, content: string): void {
  const p = join(dir, rel);
  mkdirSync(dirname(p), { recursive: true });
  writeFileSync(p, content);
}

function append(dir: string, rel: string, content: string): void {
  appendFileSync(join(dir, rel), content);
}

function makeRepo(dir: string, initial = true): string {
  mkdirSync(dir, { recursive: true });
  git(dir, ["init", "-q", "-b", "main"]);
  if (initial) {
    write(dir, "a.ts", "a1\na2\na3\n");
    write(dir, "b.ts", "b1\nb2\n");
    git(dir, ["add", "."]);
    git(dir, ["commit", "-q", "-m", "init"]);
  }
  return dir;
}

function newRepo(initial = true): string {
  return makeRepo(join(root, `repo-${++count}`), initial);
}

const paths = (items: Changes[]): string[] => items.flatMap((i) => i.files.map((f) => f.path)).sort();
const lines = (item: Changes): string[] => item.rows.map((r) => r.line).sort();

async function look(R: string, f: () => void): Promise<Changes[]> {
  await Bun.sleep(1700);
  const since = Date.now() - 100;
  f();
  return changedSince(R, since, Date.now() + 100, BUMP_FILES);
}

// covers: chain/TP-04/B-2
test("case 1: ways of writing", async () => {
  const base = newDir("c1");
  const R = makeRepo(join(base, "R"));
  const outside = join(base, "outside");
  mkdirSync(outside, { recursive: true });
  const far = join(outside, "far.ts");
  writeFileSync(far, "far\n");
  utimesSync(far, new Date(0), new Date(0));
  const drafts = join(outside, "drafts");
  mkdirSync(drafts, { recursive: true });
  writeFileSync(join(drafts, "d.ts"), "d\n");

  const first = await look(R, () => {
    write(R, "src/né w.ts", "n\n");
    append(R, "a.ts", "extra\n");
    write(R, "touched.ts", "t\n");
    utimesSync(join(R, "touched.ts"), new Date(0), new Date(0));
    write(R, "tmp.x", "b3\n");
    renameSync(join(R, "tmp.x"), join(R, "b.ts"));
    renameSync(far, join(R, "moved.ts"));
    renameSync(drafts, join(R, "src", "drafts"));
  });

  expect(first).toHaveLength(1);
  const item = first[0]!;
  expect(paths(first)).toEqual(["a.ts", "b.ts", "moved.ts", "src/drafts/d.ts", "src/né w.ts", "touched.ts"]);
  expect(lines(item)).toEqual(["A\tmoved.ts", "A\tsrc/drafts/d.ts", "A\tsrc/né w.ts", "A\ttouched.ts", "M\ta.ts", "M\tb.ts"]);
  expect(item.files).toHaveLength(6);
  expect(item.rows).toHaveLength(6);
  expect(item.files.every((f) => typeof f.at === "number")).toBe(true);
  expect(item.rows.every((r) => typeof r.at === "number")).toBe(true);

  const second = await look(R, () => {
    git(R, ["rm", "-q", "--cached", "a.ts"]);
    write(R, "a.ts", "a1\na2\na3\nextra\nagain\n");
  });
  expect(second).toHaveLength(1);
  expect(paths(second)).toEqual(["a.ts"]);
});

// covers: chain/TP-04/B-2
test("case 2: what was there before", async () => {
  const R = newRepo();
  write(R, "package.json", '{"v":1}\n');
  write(R, "app/CHANGELOG.md", "one\n");
  write(R, ".changeset/x.md", "x\n");
  write(R, ".gitignore", "dist/\n");
  write(R, "app/.changeset/y.md", "y\n");
  git(R, ["add", "."]);
  git(R, ["commit", "-q", "-m", "files"]);

  write(R, "package.json", '{"v":2}\n');
  write(R, "app/CHANGELOG.md", "two\n");
  rmSync(join(R, ".changeset/x.md"));
  rmSync(join(R, "app/.changeset/y.md"));
  rmSync(join(R, "b.ts"));
  write(R, ".changeset/z.md", "z\n");
  git(R, ["add", ".changeset/z.md"]);
  rmSync(join(R, ".changeset/z.md"));

  const items = await look(R, () => {
    write(R, "dist/x.js", "ignored\n");
    git(R, ["worktree", "add", "-q", "w", "-b", "w"]);
  });

  expect(items).toHaveLength(1);
  const item = items[0]!;
  expect(paths(items)).toEqual([]);
  expect(item.files).toEqual([]);
  expect(lines(item)).toEqual(["D\t.changeset/x.md", "D\tapp/.changeset/y.md", "M\tapp/CHANGELOG.md", "M\tpackage.json"]);
  const byLine = new Map(item.rows.map((r) => [r.line, r]));
  expect(byLine.get("D\t.changeset/x.md")?.at).toBeUndefined();
  expect(byLine.get("D\tapp/.changeset/y.md")?.at).toBeUndefined();
  expect(typeof byLine.get("M\tapp/CHANGELOG.md")?.at).toBe("number");
  expect(typeof byLine.get("M\tpackage.json")?.at).toBe("number");
});

// covers: chain/TP-04/B-2
test("case 3: the end", async () => {
  const R = newRepo();
  const since = Date.now();
  const until = since + 100;
  await Bun.sleep(700);
  write(R, "late.ts", "late\n");
  expect(existsSync(join(R, "late.ts"))).toBe(true);
  expect(statSync(join(R, "late.ts")).ctimeMs).toBeGreaterThan(until);
  const items = changedSince(R, since, until, BUMP_FILES);
  expect(items.length).toBeGreaterThan(0);
  expect(paths(items)).not.toContain("late.ts");
});

// covers: chain/TP-04/B-2
test("case 4: a commit by hand", async () => {
  let R = newRepo();
  write(R, "c.ts", "c\n");
  let items = await look(R, () => {
    write(R, "a.ts", "a1\na2\na3\nchanged\n");
    rmSync(join(R, "b.ts"));
    git(R, ["add", "."]);
    git(R, ["commit", "-q", "-m", "hand"]);
  });
  expect(items).toHaveLength(2);
  expect(items[0]).toEqual({ rows: [], files: [] });
  expect(lines(items[1]!)).toEqual(["A\tc.ts", "D\tb.ts", "M\ta.ts"]);
  expect(paths([items[1]!])).toEqual(["a.ts"]);
  expect(items[1]!.rows.every((r) => r.at === undefined)).toBe(true);

  items = await look(R, () => {
    git(R, ["commit", "-q", "--amend", "-m", "n"]);
  });
  expect(paths(items)).toEqual([]);

  const makeMerge = (label: string): string => {
    const dir = makeRepo(join(newDir(label), "R"));
    git(dir, ["checkout", "-q", "-b", "side"]);
    write(dir, "c.ts", "c\n");
    git(dir, ["add", "."]);
    git(dir, ["commit", "-q", "-m", "side"]);
    git(dir, ["checkout", "-q", "main"]);
    write(dir, "d.ts", "d\n");
    git(dir, ["add", "."]);
    git(dir, ["commit", "-q", "-m", "main"]);
    git(dir, ["merge", "-q", "--no-edit", "side"]);
    return dir;
  };

  R = makeMerge("c4-write");
  items = await look(R, () => {
    write(R, "a.ts", "a1\na2\na3\nby hand\n");
    git(R, ["commit", "-q", "-a", "--amend", "--no-edit"]);
  });
  expect(items).toHaveLength(2);
  expect(items[0]).toEqual({ rows: [], files: [] });
  expect(lines(items[1]!)).toEqual(["M\ta.ts"]);
  expect(items[1]!.rows).toEqual([{ line: "M\ta.ts" }]);
  expect(items[1]!.files.map((f) => f.path)).toEqual(["a.ts"]);
  expect(paths([items[1]!])).toEqual(["a.ts"]);

  R = makeMerge("c4-delete");
  items = await look(R, () => {
    rmSync(join(R, "a.ts"));
    git(R, ["commit", "-q", "-a", "--amend", "--no-edit"]);
  });
  expect(items).toHaveLength(2);
  expect(lines(items[1]!)).toEqual(["D\ta.ts"]);
  expect(items[1]!.files).toEqual([]);
  expect(paths(items)).toEqual([]);

  const makeOtherLines = (label: string): { R: string; pick: string } => {
    const dir = makeRepo(join(newDir(label), "R"));
    git(dir, ["checkout", "-q", "-b", "side"]);
    write(dir, "a.ts", "a1\na2\nside3\n");
    git(dir, ["commit", "-q", "-am", "side"]);
    const pick = git(dir, ["rev-parse", "HEAD"]).trim();
    git(dir, ["checkout", "-q", "main"]);
    write(dir, "a.ts", "main1\na2\na3\n");
    git(dir, ["commit", "-q", "-am", "main"]);
    return { R: dir, pick };
  };

  let setup = makeOtherLines("c4-merge");
  items = await look(setup.R, () => {
    git(setup.R, ["merge", "-q", "--no-edit", "side"]);
    git(setup.R, ["commit", "-q", "--amend", "-m", "n"]);
  });
  expect(paths(items)).toEqual([]);
  expect(items.every((i) => i.rows.length === 0 && i.files.length === 0)).toBe(true);

  setup = makeOtherLines("c4-pick");
  items = await look(setup.R, () => {
    git(setup.R, ["cherry-pick", setup.pick]);
    git(setup.R, ["commit", "-q", "--amend", "-m", "n"]);
  });
  expect(paths(items)).toEqual([]);
  expect(items.every((i) => i.rows.length === 0 && i.files.length === 0)).toBe(true);

  R = makeRepo(join(newDir("c4-first"), "R"));
  git(R, ["checkout", "-q", "-b", "side"]);
  write(R, "a.ts", "side1\nside2\nside3\n");
  git(R, ["commit", "-q", "-am", "side"]);
  git(R, ["checkout", "-q", "main"]);
  write(R, "b.ts", "b1\nb2\nmain\n");
  git(R, ["commit", "-q", "-am", "main"]);
  git(R, ["merge", "-q", "--no-edit", "side"]);
  const firstParentText = git(R, ["show", "HEAD^1:a.ts"]);
  items = await look(R, () => {
    write(R, "a.ts", firstParentText);
    git(R, ["commit", "-q", "-a", "--amend", "--no-edit"]);
  });
  expect(paths(items)).toEqual(["a.ts"]);
  expect(lines(items[1]!)).toEqual(["M\ta.ts"]);
  expect(items[1]!.files.map((f) => f.path)).toEqual(["a.ts"]);
});

// covers: chain/TP-04/B-2
test("case 5: no longer what the commit gave", async () => {
  const R = newRepo();
  git(R, ["branch", "other"]);
  const items = await look(R, () => {
    write(R, "a.ts", "a1\na2\na3\nchanged\n");
    git(R, ["add", "a.ts"]);
    git(R, ["commit", "-q", "-m", "change"]);
    git(R, ["checkout", "-q", "other"]);
  });
  expect(items).toHaveLength(2);
  expect(paths(items)).toEqual([]);
  expect(lines(items[1]!)).toEqual(["M\ta.ts"]);
  expect(items[1]!.files).toEqual([]);
});

// covers: chain/TP-04/B-2
test("case 6: from another place", async () => {
  const setupSideMain = (label: string) => {
    const R = makeRepo(join(newDir(label), "R"));
    git(R, ["checkout", "-q", "-b", "side"]);
    write(R, "a.ts", "a1\na2\na3\nside\n");
    git(R, ["commit", "-q", "-am", "side"]);
    const side = git(R, ["rev-parse", "HEAD"]).trim();
    git(R, ["checkout", "-q", "main"]);
    write(R, "b.ts", "b1\nb2\nmain\n");
    git(R, ["commit", "-q", "-am", "main"]);
    const mainCommit = git(R, ["rev-parse", "HEAD"]).trim();
    return { R, side, mainCommit };
  };

  const operations: [string, (c: { R: string; side: string; mainCommit: string }) => string[]][] = [
    ["checkout", () => ["checkout", "-q", "side"]],
    ["merge", () => ["merge", "-q", "--no-edit", "side"]],
    ["rebase", () => ["rebase", "-q", "side"]],
    ["cherry-pick", (c) => ["cherry-pick", c.side]],
    ["reset", () => ["reset", "-q", "--hard", "side"]],
    ["pull", () => ["pull", "-q", "--no-rebase", "--no-edit", ".", "side"]],
    ["revert", (c) => ["revert", "--no-edit", c.mainCommit]],
  ];

  for (const [name, args] of operations) {
    const c = setupSideMain(`c6-${name}`);
    git(c.R, ["checkout", "-q", "-b", "new", "main"]);
    const items = await look(c.R, () => {
      git(c.R, args(c));
    });
    expect(paths(items), name).toEqual([]);
  }

  {
    const c = setupSideMain("c6-am");
    const patch = join(newDir("c6-am-patch"), "side.patch");
    writeFileSync(patch, git(c.R, ["format-patch", "-1", "--stdout", "side"]));
    git(c.R, ["checkout", "-q", "-b", "new", "main"]);
    const items = await look(c.R, () => {
      git(c.R, ["am", "-q", typed(patch)]);
    });
    expect(paths(items), "am").toEqual([]);
  }

  {
    const c = setupSideMain("c6-squash");
    git(c.R, ["checkout", "-q", "-b", "new", "main"]);
    const items = await look(c.R, () => {
      git(c.R, ["merge", "-q", "--squash", "side"]);
    });
    expect(paths(items), "squash").toEqual(["a.ts"]);
  }

  {
    const c = setupSideMain("c6-stash");
    git(c.R, ["checkout", "-q", "-b", "new", "main"]);
    write(c.R, "a.ts", "a1\na2\na3\nstashed\n");
    git(c.R, ["stash", "push", "-q", "-m", "change"]);
    const items = await look(c.R, () => {
      git(c.R, ["stash", "pop", "-q"]);
    });
    expect(paths(items), "stash").toEqual(["a.ts"]);
  }
});

// covers: chain/TP-04/B-2
test("case 7: not finished", async () => {
  const makeMergeConflict = (): string => {
    const R = newRepo();
    git(R, ["checkout", "-q", "-b", "side"]);
    write(R, "a.ts", "a1\nside\na3\n");
    git(R, ["commit", "-q", "-am", "side"]);
    git(R, ["checkout", "-q", "main"]);
    write(R, "a.ts", "a1\nmain\na3\n");
    git(R, ["commit", "-q", "-am", "main"]);
    const r = runGit(R, ["merge", "side"]);
    if (r.status === 0) throw new Error("expected merge conflict");
    return R;
  };

  const makeCherryConflict = (): string => {
    const R = newRepo();
    git(R, ["checkout", "-q", "-b", "side"]);
    write(R, "a.ts", "a1\nside\na3\n");
    git(R, ["commit", "-q", "-am", "side"]);
    const commit = git(R, ["rev-parse", "HEAD"]).trim();
    git(R, ["checkout", "-q", "main"]);
    write(R, "a.ts", "a1\nmain\na3\n");
    git(R, ["commit", "-q", "-am", "main"]);
    const r = runGit(R, ["cherry-pick", commit]);
    if (r.status === 0) throw new Error("expected cherry-pick conflict");
    return R;
  };

  const makeRevertConflict = (): string => {
    const R = newRepo();
    write(R, "a.ts", "a1\nchange1\na3\n");
    git(R, ["commit", "-q", "-am", "one"]);
    const one = git(R, ["rev-parse", "HEAD"]).trim();
    write(R, "a.ts", "a1\nchange2\na3\n");
    git(R, ["commit", "-q", "-am", "two"]);
    const r = runGit(R, ["revert", one]);
    if (r.status === 0) throw new Error("expected revert conflict");
    return R;
  };

  const makeReapplyConflict = (): string => {
    const R = newRepo();
    write(R, "a.ts", "a1\nchange1\na3\n");
    git(R, ["commit", "-q", "-am", "one"]);
    const one = git(R, ["rev-parse", "HEAD"]).trim();
    write(R, "a.ts", "a1\nchange2\na3\n");
    git(R, ["commit", "-q", "-am", "two"]);
    const r1 = runGit(R, ["revert", one]);
    if (r1.status === 0) throw new Error("expected revert conflict");
    write(R, "a.ts", "a1\nresolved\na3\n");
    git(R, ["commit", "-q", "-a", "--no-edit"]);
    const revertCommit = git(R, ["rev-parse", "HEAD"]).trim();
    const subject = git(R, ["log", "-1", "--format=%s"]).trim();
    if (!subject.startsWith('Revert "')) throw new Error("unexpected revert title: " + subject);
    write(R, "a.ts", "a1\nmore\na3\n");
    git(R, ["commit", "-q", "-am", "more"]);
    const r2 = runGit(R, ["revert", revertCommit]);
    if (r2.status === 0) throw new Error("expected reapply conflict");
    return R;
  };

  const makeRebaseConflict = (): string => {
    const R = newRepo();
    git(R, ["checkout", "-q", "-b", "side"]);
    write(R, "a.ts", "a1\nside\na3\n");
    git(R, ["commit", "-q", "-am", "side"]);
    git(R, ["checkout", "-q", "main"]);
    write(R, "a.ts", "a1\nmain\na3\n");
    git(R, ["commit", "-q", "-am", "main"]);
    git(R, ["checkout", "-q", "-b", "new", "main"]);
    const r = runGit(R, ["rebase", "side"]);
    if (r.status === 0) throw new Error("expected rebase conflict");
    return R;
  };

  const makeAmConflict = (): string => {
    const R = newRepo();
    git(R, ["checkout", "-q", "-b", "side"]);
    write(R, "a.ts", "a1\nside\na3\n");
    git(R, ["commit", "-q", "-am", "side"]);
    const patch = join(newDir("c7-am-patch"), "side.patch");
    writeFileSync(patch, git(R, ["format-patch", "-1", "--stdout", "side"]));
    git(R, ["checkout", "-q", "main"]);
    write(R, "a.ts", "a1\nmain\na3\n");
    git(R, ["commit", "-q", "-am", "main"]);
    const r = runGit(R, ["am", "-q", typed(patch)]);
    if (r.status === 0) throw new Error("expected am conflict");
    return R;
  };

  const allEmpty = (items: Changes[]) => items.every((i) => i.rows.length === 0 && i.files.length === 0);

  let R = makeMergeConflict();
  let items = await look(R, () => {
    write(R, "n.ts", "n\n");
  });
  expect(items).toEqual([]);

  R = makeMergeConflict();
  items = await look(R, () => {
    write(R, "a.ts", "a1\nresolved\na3\n");
    git(R, ["commit", "-q", "-a", "--no-edit"]);
  });
  expect(paths(items)).toEqual([]);
  expect(allEmpty(items)).toBe(true);

  R = makeCherryConflict();
  items = await look(R, () => {
    write(R, "n.ts", "n\n");
  });
  expect(items).toEqual([]);

  R = makeCherryConflict();
  items = await look(R, () => {
    write(R, "a.ts", "a1\nresolved\na3\n");
    git(R, ["commit", "-q", "-a", "--no-edit"]);
  });
  expect(paths(items)).toEqual([]);
  expect(allEmpty(items)).toBe(true);

  R = makeRevertConflict();
  items = await look(R, () => {
    write(R, "n.ts", "n\n");
  });
  expect(items).toEqual([]);

  R = makeRevertConflict();
  items = await look(R, () => {
    write(R, "a.ts", "a1\nresolved\na3\n");
    git(R, ["commit", "-q", "-a", "--no-edit"]);
  });
  expect(git(R, ["log", "-1", "--format=%s"]).trim().startsWith('Revert "')).toBe(true);
  expect(paths(items)).toEqual([]);
  expect(allEmpty(items)).toBe(true);

  R = makeReapplyConflict();
  items = await look(R, () => {
    write(R, "n.ts", "n\n");
  });
  expect(items).toEqual([]);

  R = makeReapplyConflict();
  items = await look(R, () => {
    write(R, "a.ts", "a1\nresolved2\na3\n");
    git(R, ["commit", "-q", "-a", "--no-edit"]);
  });
  const subject = git(R, ["log", "-1", "--format=%s"]).trim();
  expect(subject.startsWith('Reapply "') || subject.startsWith('Revert "Revert')).toBe(true);
  expect(paths(items)).toEqual([]);
  expect(allEmpty(items)).toBe(true);

  R = makeRebaseConflict();
  items = await look(R, () => {
    write(R, "n.ts", "n\n");
  });
  expect(items).toEqual([]);

  R = makeAmConflict();
  items = await look(R, () => {
    write(R, "n.ts", "n\n");
  });
  expect(items).toEqual([]);
});

// covers: chain/TP-04/B-2
test("case 8: no commit yet and a broken git folder", async () => {
  let R = newRepo(false);
  let items = await look(R, () => {
    write(R, "a.ts", "a\n");
  });
  expect(items).toHaveLength(1);
  expect(paths(items)).toEqual(["a.ts"]);
  expect(lines(items[0]!)).toEqual(["A\ta.ts"]);
  expect(items[0]!.files).toHaveLength(1);
  expect(items[0]!.files[0]!.path).toBe("a.ts");
  expect(typeof items[0]!.files[0]!.at).toBe("number");

  R = newRepo(false);
  items = await look(R, () => {
    write(R, "a.ts", "a\n");
    git(R, ["add", "a.ts"]);
    git(R, ["commit", "-q", "-m", "first"]);
  });
  expect(items).toHaveLength(2);
  expect(items[0]).toEqual({ rows: [], files: [] });
  expect(paths(items)).toEqual(["a.ts"]);
  expect(lines(items[1]!)).toEqual(["A\ta.ts"]);
  expect(items[1]!.files.map((f) => f.path)).toEqual(["a.ts"]);

  R = newRepo();
  writeFileSync(join(R, ".git", "HEAD"), "nonsense\n");
  let caught: unknown;
  try {
    changedSince(R, Date.now() - 1000, Date.now(), BUMP_FILES);
  } catch (e) {
    caught = e;
  }
  expect(caught).toBeInstanceOf(Error);
  expect((caught as Error).message).toContain("not a git repository");
});

// covers: chain/TP-04/B-2
test("case 9: line ends", async () => {
  const R = newRepo();
  write(R, "w.ts", "w1\r\nw2\r\n");
  git(R, ["add", "w.ts"]);
  git(R, ["commit", "-q", "-m", "w"]);
  git(R, ["config", "core.autocrlf", "true"]);

  const items = await look(R, () => {
    write(R, "w.ts", "w1\r\nw2 changed\r\n");
    git(R, ["commit", "-q", "-am", "change w"], GIT_NO_AUTO);
  });
  expect(items).toHaveLength(2);
  expect(paths(items)).toEqual(["w.ts"]);
  expect(lines(items[1]!)).toEqual(["M\tw.ts"]);
  expect(items[1]!.files.map((f) => f.path)).toEqual(["w.ts"]);
  expect(readFileSync(join(R, "w.ts"), "utf8")).toContain("\r\n");
});

// covers: chain/TP-04/B-2
test("case 10: a submodule", async () => {
  const other = newRepo();
  const R = newRepo();
  git(R, ["-c", "protocol.file.allow=always", "submodule", "add", "-q", typed(other), "lib"]);
  const items = await look(R, () => {
    write(R, "lib/x.ts", "x\n");
  });
  expect(paths(items)).toEqual([]);
  expect(items.every((i) => i.rows.length === 0 && i.files.length === 0)).toBe(true);
});
