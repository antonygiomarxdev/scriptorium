import { existsSync, lstatSync, realpathSync, statSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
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
