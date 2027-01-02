import { existsSync, lstatSync, readdirSync, readFileSync, realpathSync, statSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { dirname, join, relative, resolve } from "node:path";
import { samePath, typed } from "../../scripts/paths.ts";

// Take out the quotes around each quoted part of a shell word, keeping a quote of the other kind.
function unquote(token: string): string {
  const s = token.replaceAll("\\ ", " ");
  let out = "";
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '"' || c === "'") {
      const end = s.indexOf(c, i + 1);
      if (end > i) {
        out += s.slice(i + 1, end);
        i = end;
        continue;
      }
    }
    out += c;
  }
  return out;
}

// Each word the shell would see in a text, read as one match at a time.
function eachShellWord(text: string, add: (word: string) => void): void {
  const re = /(?:\\ |"[^"]*"|'[^']*'|[^\s"'`;,|&<>()])+/g;
  for (const m of text.matchAll(re)) add(unquote(m[0]));
}

function collectWords(command: string, cwd: string): string[] {
  const shares: string[] = [];
  for (const base of [cwd, homedir()]) {
    const m = /^\/\/[^/]+\/[^/]+\//.exec(typed(base) + "/");
    if (m) shares.push(m[0].toLowerCase());
  }
  const words = new Set<string>();
  const add = (raw: string): void => {
    const w = raw.trim();
    if (!w) return;
    // A word with = counts whole and after its first =, each on its own.
    const parts = w.includes("=") ? [w, w.slice(w.indexOf("=") + 1)] : [w];
    for (const part of parts) {
      const t = part.trim();
      if (!t || t.length > 1000) continue;
      const p = typed(t);
      if (p.startsWith("//") && !shares.some((s) => (p + "/").toLowerCase().startsWith(s))) continue;
      words.add(t);
    }
  };

  for (const t of command.split(/[\s"'`;,|&<>()]+/)) add(t);
  for (const t of command.split('"')) add(t);
  for (const t of command.split("'")) add(t);
  for (const t of command.split(/["']/)) add(t);
  eachShellWord(command, add);
  for (const line of command.split(/\r?\n/)) eachShellWord(line, add);
  return [...words];
}

function lstatOf(p: string) {
  try {
    return lstatSync(p);
  } catch {
    return undefined;
  }
}

function realOf(p: string): string | undefined {
  try {
    return realpathSync.native(p);
  } catch {
    return undefined;
  }
}

// Git takes .git as a file, or as a folder that holds HEAD.
function hasGit(dir: string): boolean {
  try {
    const g = join(dir, ".git");
    const s = statSync(g);
    return s.isFile() || (s.isDirectory() && existsSync(join(g, "HEAD")));
  } catch {
    return false;
  }
}

function isFolder(p: string): boolean {
  try {
    return statSync(p).isDirectory();
  } catch {
    return false;
  }
}

// A path has one worktree: the nearest folder above it that holds .git.
function worktreesAt(start: string): string[] {
  for (let dir = start; ; ) {
    if (hasGit(dir)) return [dir];
    const up = dirname(dir);
    if (up === dir) break;
    dir = up;
  }
  return [];
}

function pathWorktrees(p: string): string[] {
  const st = lstatOf(p);
  const link = st?.isSymbolicLink() ?? false;
  const present = st !== undefined || existsSync(p);
  if (present) {
    const real = realOf(p);
    if (!real) {
      if (!link) return [];
      // A link to nothing still changes in the folder that holds it.
      const holder = realOf(dirname(p));
      return holder ? worktreesAt(holder) : [];
    }
    const out = worktreesAt(real);
    if (link) {
      const holder = realOf(dirname(p));
      if (holder) out.push(...worktreesAt(holder));
    }
    return out;
  }
  const holder = realOf(dirname(p));
  return holder ? worktreesAt(holder) : [];
}

function candidatePath(word: string, cwd: string): string | undefined {
  if (!word.includes("/") && !word.includes("\\")) {
    const p = resolve(cwd, word);
    const st = lstatOf(p);
    return st && (st.isDirectory() || st.isSymbolicLink()) ? p : undefined;
  }
  let p = typed(word);
  if (p.startsWith("~/")) p = typed(homedir()) + p.slice(1);
  const drive = /^\/([A-Za-z])\//.exec(p);
  if (drive && existsSync(`${drive[1]}:/`)) p = `${drive[1]}:/${p.slice(3)}`;
  if (p.startsWith("/tmp/") && !existsSync(resolve(cwd, "/tmp"))) p = typed(tmpdir()) + "/" + p.slice(5);
  const full = resolve(cwd, p);
  return lstatOf(full) || isFolder(dirname(full)) ? full : undefined;
}

function cwdWorktrees(cwd: string): string[] {
  for (let p = resolve(cwd); ; ) {
    const real = realOf(p);
    if (real) return worktreesAt(real);
    const up = dirname(p);
    if (up === p) return [];
    p = up;
  }
}

export type Changes = { rows: { line: string; at?: number }[]; files: { path: string; at: number }[] };

type GitResult = { status: number; stdout: string; stderr: string };

function gitIn(worktree: string, args: string[]): GitResult {
  const r = Bun.spawnSync(["git", "--no-optional-locks", "-c", "core.quotepath=off", ...args], {
    cwd: worktree,
    stdout: "pipe",
    stderr: "pipe",
    maxBuffer: 2 ** 30,
  });
  return { status: r.exitCode ?? -1, stdout: r.stdout.toString(), stderr: r.stderr.toString() };
}

function gitOk(worktree: string, args: string[]): string {
  const r = gitIn(worktree, args);
  if (r.status !== 0) throw new Error(r.stderr || `git ${args.join(" ")} failed`);
  return r.stdout;
}

function readFileText(p: string): string | undefined {
  try {
    return readFileSync(p, "utf8");
  } catch {
    return undefined;
  }
}

function folderNames(dir: string): string[] {
  try {
    return readdirSync(dir).filter((name) => lstatOf(join(dir, name))?.isDirectory() ?? false);
  } catch {
    return [];
  }
}

function coreWorktree(root: string, gitFolder: string): string | undefined {
  for (const name of ["config.worktree", "config"]) {
    const file = join(gitFolder, name);
    if (!existsSync(file)) continue;
    const r = gitIn(root, ["config", "--file", file, "core.worktree"]);
    if (r.status !== 0) continue;
    const value = r.stdout.replace(/\r?\n$/, "");
    if (value.length > 0) return value;
  }
  return undefined;
}

// Two paths are the same folder only when the disk says so.
function sameFolder(a: string, b: string): boolean {
  try {
    const sa = statSync(a, { bigint: true });
    const sb = statSync(b, { bigint: true });
    return sa.dev === sb.dev && sa.ino === sb.ino && sa.ino !== 0n;
  } catch {
    return false;
  }
}

export function sharesRepository(worktree: string, project: string): boolean {
  const root = cwdWorktrees(project)[0];
  if (!root) return false;

  const commonOut = gitOk(root, ["rev-parse", "--git-common-dir"]).trim();
  const commonPath = realOf(resolve(root, commonOut));
  if (!commonPath) throw new Error(`cannot resolve git common dir: ${commonOut}`);
  const listOut = gitOk(root, ["worktree", "list", "--porcelain", "-z"]);
  const listed: string[] = [];
  for (const token of listOut.split("\0")) {
    if (token.startsWith("worktree ")) listed.push(token.slice("worktree ".length));
  }

  const realWorktree = realOf(worktree);
  if (!realWorktree) return false;
  const realRoot = realOf(root);
  if (realRoot !== undefined && realWorktree === realRoot) return true;
  if (sameFolder(realWorktree, root)) return true;

  const pairs: { folder: string; git: string }[] = [];
  if (listed[0]) pairs.push({ folder: listed[0], git: commonPath });

  const mainCore = coreWorktree(root, commonPath);
  if (mainCore) pairs.push({ folder: resolve(commonPath, mainCore), git: commonPath });

  const worktreeGitFolders: string[] = [];
  const worktreesDir = join(commonPath, "worktrees");
  for (const name of folderNames(worktreesDir)) {
    const f = join(worktreesDir, name);
    worktreeGitFolders.push(f);
    const raw = readFileText(join(f, "gitdir"));
    if (raw === undefined) continue;
    const value = raw.replace(/\r?\n$/, "");
    if (!value) continue;
    const parent = dirname(resolve(f, value));
    if (listed.some((p) => sameFolder(p, parent))) pairs.push({ folder: parent, git: f });
  }

  const readModules = (modulesDir: string): void => {
    for (const name of folderNames(modulesDir)) {
      const candidate = join(modulesDir, name);
      if (lstatOf(join(candidate, "HEAD"))?.isFile()) {
        const value = coreWorktree(root, candidate);
        if (value) pairs.push({ folder: resolve(candidate, value), git: candidate });
        readModules(join(candidate, "modules"));
      } else {
        readModules(candidate);
      }
    }
  };
  readModules(join(commonPath, "modules"));
  for (const f of worktreeGitFolders) readModules(join(f, "modules"));

  for (const pair of pairs) {
    if (!sameFolder(pair.folder, realWorktree)) continue;
    const gitPath = join(realWorktree, ".git");
    const st = lstatOf(gitPath);
    if (!st || st.isSymbolicLink()) continue;
    if (st.isDirectory()) {
      if (sameFolder(gitPath, pair.git)) return true;
      continue;
    }
    if (!st.isFile()) continue;
    const raw = readFileText(gitPath);
    if (raw === undefined) continue;
    const text = raw.replace(/\r?\n$/, "");
    if (text === `gitdir: ${typed(pair.git)}` || text === `gitdir: ${typed(relative(realWorktree, pair.git))}`) return true;
  }
  return false;
}

function isChangesetPath(path: string): boolean {
  return /(^|\/)\.changeset\/[^/]+\.md$/.test(path);
}

function isBumpPath(path: string, bumpFiles: string[]): boolean {
  return bumpFiles.some((b) => path === b || path.endsWith("/" + b));
}

function diffTreePairs(out: string): { letter: string; path: string; newId: string }[] {
  const tokens = out.split("\0");
  const pairs: { letter: string; path: string; newId: string }[] = [];
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    if (!token || !token.startsWith(":")) continue;
    const m = /^:(\S+) (\S+) (\S+) (\S+) (\S+)$/.exec(token);
    if (!m) continue;
    const path = tokens[++i];
    if (path === undefined) continue;
    pairs.push({ newId: m[4]!, letter: m[5]!, path });
  }
  return pairs;
}

export function changedSince(worktree: string, since: number, until: number, bumpFiles: string[]): Changes[] {
  const root = resolve(worktree);
  const gitDir = resolve(root, gitOk(root, ["rev-parse", "--git-dir"]).trim());
  const unfinished = ["MERGE_HEAD", "CHERRY_PICK_HEAD", "REVERT_HEAD", "rebase-merge", "rebase-apply", "sequencer"];
  if (unfinished.some((name) => existsSync(join(gitDir, name)))) return [];

  const statusOut = gitOk(root, ["status", "--porcelain", "-z", "-uall", "--no-renames", "--ignore-submodules=dirty"]);
  const entries: { path: string; letter: string }[] = [];
  const statusPaths = new Set<string>();
  const seen = new Set<string>();
  for (const raw of statusOut.split("\0")) {
    if (!raw) continue;
    const x = raw[0];
    const y = raw[1];
    const path = raw.slice(3);
    statusPaths.add(path);
    if (x === "A" && y === "D") continue;
    if (seen.has(path)) continue;
    seen.add(path);
    const letter = x === "D" || y === "D" ? "D" : x === "A" || y === "A" || (x === "?" && y === "?") ? "A" : "M";
    entries.push({ path, letter });
  }

  const folderCache = new Map<string, { ctime: number; mtime: number }>();
  const inRange = (t: number): boolean => t >= since && t <= until;

  type Disk = { exists: boolean; isDir: boolean; time?: number };
  const disk = (rel: string): Disk => {
    const segments = rel.split("/").filter((s) => s.length > 0);
    const full = join(root, ...segments);
    const st = lstatOf(full);
    if (!st) return { exists: false, isDir: false };
    if (st.isDirectory()) return { exists: true, isDir: true };
    let time = st.ctimeMs;
    let folderRel = "";
    for (let i = 0; i < segments.length - 1; i++) {
      folderRel = folderRel ? folderRel + "/" + segments[i] : (segments[i] ?? "");
      let info = folderCache.get(folderRel);
      if (!info) {
        const fst = lstatOf(join(root, ...folderRel.split("/")));
        info = fst && fst.isDirectory() ? { ctime: fst.ctimeMs, mtime: fst.mtimeMs } : { ctime: Number.NaN, mtime: Number.NaN };
        folderCache.set(folderRel, info);
      }
      if (Number.isFinite(info.ctime) && inRange(info.ctime) && info.mtime < since && info.ctime > time) time = info.ctime;
    }
    return { exists: true, isDir: false, time };
  };

  const firstRows: Changes["rows"] = [];
  const firstFiles: Changes["files"] = [];
  for (const { path, letter } of entries) {
    const info = disk(path);
    const time = info.exists && !info.isDir ? info.time : undefined;
    if (time !== undefined && inRange(time)) {
      firstFiles.push({ path, at: time });
      firstRows.push({ line: letter + "\t" + path, at: time });
    } else if (letter === "D" && isChangesetPath(path)) {
      firstRows.push({ line: "D\t" + path });
    } else if (time !== undefined && !inRange(time) && isBumpPath(path, bumpFiles)) {
      firstRows.push({ line: letter + "\t" + path, at: time });
    }
  }
  const first: Changes = { rows: firstRows, files: firstFiles };

  const verify = gitIn(root, ["rev-parse", "--verify", "--quiet", "HEAD"]);
  if (verify.status === 1) return [first];
  if (verify.status !== 0) throw new Error(verify.stderr || "git rev-parse --verify --quiet HEAD failed");

  const reflogOut = gitOk(root, ["log", "-g", "--no-show-signature", "--date=unix", "--format=%H%x09%gd%x09%gs"]);
  const reflog = reflogOut
    .split("\n")
    .filter((line) => line.length > 0)
    .map((line) => {
      const a = line.indexOf("\t");
      const b = line.indexOf("\t", a + 1);
      const hash = line.slice(0, a);
      const selector = line.slice(a + 1, b);
      const text = line.slice(b + 1);
      const m = /@\{(\d+)\}/.exec(selector);
      return { hash, second: m ? Number(m[1]) : -1, text };
    });

  const sinceSecond = Math.floor(since / 1000);
  let headTree: Map<string, string> | undefined;
  const treeId = (path: string): string | undefined => {
    if (!headTree) {
      headTree = new Map();
      for (const rec of gitOk(root, ["ls-tree", "-r", "-z", "HEAD"]).split("\0")) {
        if (!rec) continue;
        const tab = rec.indexOf("\t");
        if (tab === -1) continue;
        const id = rec.slice(0, tab).split(" ")[2] ?? "";
        headTree.set(rec.slice(tab + 1), id);
      }
    }
    return headTree.get(path);
  };

  const items: Changes[] = [first];
  for (let index = 0; index < reflog.length; index++) {
    const entry = reflog[index]!;
    if (entry.second < sinceSecond) continue;
    if (!entry.text.startsWith("commit")) continue;
    if (entry.text.startsWith("commit (merge)") || entry.text.startsWith("commit (cherry-pick)")) continue;
    if (entry.text.startsWith('commit: Revert "') || entry.text.startsWith('commit: Reapply "')) continue;

    const pairArgs = ["diff-tree", "--no-commit-id", "--raw", "--no-renames", "--abbrev=40", "-r", "--root", "-z"];
    const replaced = entry.text.startsWith("commit (amend)") ? reflog[index + 1]?.hash : undefined;
    const pairs = diffTreePairs(gitOk(root, [...pairArgs, ...(replaced ? [replaced, entry.hash] : [entry.hash])]));
    const rows: Changes["rows"] = pairs.map((p) => ({ line: p.letter + "\t" + p.path }));
    const files: Changes["files"] = [];
    for (const p of pairs) {
      if (p.letter === "D") continue;
      const info = disk(p.path);
      if (!info.exists || info.isDir || info.time === undefined) continue;
      if (!inRange(info.time)) continue;
      if (statusPaths.has(p.path)) continue;
      const id = treeId(p.path);
      if (id !== undefined && id.slice(0, 40) === p.newId.slice(0, 40)) files.push({ path: p.path, at: info.time });
    }
    items.push({ rows, files });
  }
  return items;
}

export function worktreesNamed(command: string, cwd: string): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  const add = (p: string): void => {
    const key = samePath(p);
    if (seen.has(key)) return;
    seen.add(key);
    out.push(p);
  };
  for (const wt of cwdWorktrees(cwd)) add(wt);
  for (const word of collectWords(command, cwd)) {
    const p = candidatePath(word, cwd);
    if (!p) continue;
    for (const wt of pathWorktrees(p)) add(wt);
  }
  return out;
}
