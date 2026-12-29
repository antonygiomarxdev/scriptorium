import { createHash } from "node:crypto";
import { chmodSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, unlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { samePath } from "../../scripts/paths.ts";

// The note of a worktree of a command in the background: when it was last looked at, and the files already told.
export type Note = { worktree: string; since: number; told: string[] };

const SESSION = /^[\w-]+$/;
const TRIES = 20;
const WAIT_MS = 25;
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

// A short wait without a timer, since every step of a note is synchronous.
function pause(): void {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, WAIT_MS);
}

const codeOf = (e: unknown): string | undefined => {
  if (typeof e !== "object" || e === null || !("code" in e)) return undefined;
  const code = (e as { code?: unknown }).code;
  return typeof code === "string" ? code : undefined;
};

const absent = (e: unknown): boolean => {
  const code = codeOf(e);
  return code === "ENOENT" || code === "ENOTDIR";
};

// The shell folder is asked for at each call: the temporary folder may change.
const homeDir = (): string => join(tmpdir(), "scriptorium-shell");

const hashOf = (worktree: string): string => createHash("sha256").update(samePath(worktree)).digest("hex").slice(0, 16);

// A worktree holds .git as a file or a folder; a refused look leaves it unknown.
function holdsGit(dir: string): "held" | "gone" | "unknown" {
  for (let i = 0; i < TRIES; i++) {
    try {
      const st = statSync(join(dir, ".git"));
      return st.isFile() || st.isDirectory() ? "held" : "gone";
    } catch (e) {
      if (absent(e)) return "gone";
      if (i === TRIES - 1) return "unknown";
      pause();
    }
  }
  return "unknown";
}

function listDir(dir: string): string[] | undefined {
  for (let i = 0; i < TRIES; i++) {
    try {
      return readdirSync(dir);
    } catch (e) {
      if (absent(e)) return undefined;
      if (i === TRIES - 1) return undefined;
      pause();
    }
  }
  return undefined;
}

function readText(file: string): string | undefined {
  for (let i = 0; i < TRIES; i++) {
    try {
      return readFileSync(file, "utf8");
    } catch (e) {
      if (absent(e)) return undefined;
      if (i === TRIES - 1) return undefined;
      pause();
    }
  }
  return undefined;
}

function removeFile(file: string): void {
  for (let i = 0; i < TRIES; i++) {
    try {
      unlinkSync(file);
      return;
    } catch (e) {
      if (absent(e)) return;
      if (i === TRIES - 1) return;
      pause();
    }
  }
}

function asNote(raw: unknown): Note | undefined {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return undefined;
  const r = raw as Record<string, unknown>;
  if (typeof r.worktree !== "string" || typeof r.since !== "number" || !Array.isArray(r.told)) return undefined;
  return { worktree: r.worktree, since: r.since, told: r.told as string[] };
}

// The notes of a session, leaving out broken ones and deleting those whose worktree is gone.
export function readNotes(session: string): Note[] {
  if (!SESSION.test(session)) return [];
  const dir = join(homeDir(), session);
  const names = listDir(dir);
  if (!names) return [];
  const notes: Note[] = [];
  for (const name of names) {
    if (!name.endsWith(".json")) continue;
    const file = join(dir, name);
    const text = readText(file);
    if (text === undefined) continue;
    let raw: unknown;
    try {
      raw = JSON.parse(text);
    } catch {
      continue;
    }
    const note = asNote(raw);
    if (!note) continue;
    const git = holdsGit(note.worktree);
    if (git === "gone") {
      removeFile(file);
      continue;
    }
    if (git === "unknown") continue;
    notes.push(note);
  }
  return notes;
}

// Delete old notes of any session, each step once: folders of other users must cost no time.
function cleanOld(home: string): void {
  let homeStat;
  try {
    homeStat = lstatSync(home);
  } catch {
    return;
  }
  if (!homeStat.isDirectory()) return;
  let sessions: string[];
  try {
    sessions = readdirSync(home);
  } catch {
    return;
  }
  const cutoff = Date.now() - SEVEN_DAYS_MS;
  for (const session of sessions) {
    const dir = join(home, session);
    try {
      if (!lstatSync(dir).isDirectory()) continue;
    } catch {
      continue;
    }
    let files: string[];
    try {
      files = readdirSync(dir);
    } catch {
      continue;
    }
    for (const name of files) {
      if (!name.endsWith(".json") && !name.endsWith(".tmp")) continue;
      const file = join(dir, name);
      try {
        const st = lstatSync(file);
        if (!st.isFile() || st.mtimeMs >= cutoff) continue;
        unlinkSync(file);
      } catch {
        // Passed over.
      }
    }
  }
}

// Make one folder; the shell folder gets its shared sticky mode when made here.
function ensureDir(dir: string, mode: number, shared: boolean): void {
  try {
    mkdirSync(dir, { mode });
    if (shared) chmodSync(dir, mode);
  } catch (e) {
    if (codeOf(e) !== "EEXIST") throw e;
  }
}

// Write the note through a temporary file beside it, retrying the whole write when the system refuses.
export function writeNote(session: string, note: Note): void {
  if (!SESSION.test(session)) return;
  const home = homeDir();
  const dir = join(home, session);
  const hash = hashOf(note.worktree);
  const file = join(dir, hash + ".json");
  const tmp = join(dir, hash + "." + process.pid + ".tmp");
  const text = JSON.stringify(note);
  if (!existsSync(dir)) cleanOld(home);
  for (let i = 0; i < TRIES; i++) {
    try {
      ensureDir(home, 0o1777, true);
      ensureDir(dir, 0o700, false);
      writeFileSync(tmp, text);
      renameSync(tmp, file);
      return;
    } catch (e) {
      removeFile(tmp);
      if (i === TRIES - 1) throw new Error(`its note cannot be written in ${dir}`);
      pause();
    }
  }
}

// Delete the folder of a session; a missing one is already done.
export function dropNotes(session: string): void {
  if (!SESSION.test(session)) return;
  const dir = join(homeDir(), session);
  for (let i = 0; i < TRIES; i++) {
    try {
      rmSync(dir, { recursive: true, force: true });
      return;
    } catch (e) {
      if (absent(e)) return;
      if (i === TRIES - 1) return;
      pause();
    }
  }
}
