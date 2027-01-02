#!/usr/bin/env bun
// FRD-04 PostToolUse on Bash, PowerShell and Monitor: after a shell command, refuse the changed files the gate refuses, in the worktrees of the session project's repository that cwd and the paths the command names point to, with the rows of the command. A version bump is left alone as at commit time, and a worktree with more than 1,000 changed files is not judged.
// Hook input (JSON) arrives on stdin. Exit 2 with the refusal or a failure line; exit 0 when allowed, not a chain project, or format 1 (warning only).
import { join, relative, resolve } from "node:path";
import { changedSince, sharesRepository, worktreesNamed } from "../src/shell/index.ts";
import { gate, readFormat } from "./format.ts";
import { chainState } from "./gate.ts";
import { projectOf } from "./hook-doc-check.ts";
import { samePath, toPosix } from "./paths.ts";
import { commitRefusals, gated, RELEASE_BUMP_FILES } from "./pre-commit.ts";

const messageOf = (e: unknown) => (e instanceof Error ? e.message : String(e)).trim().replace(/\s*[\r\n]+\s*/g, " ");
const unchecked = (folder: string, e: unknown) => `Scriptorium: the files that command changed in ${toPosix(folder)} were not checked: ${messageOf(e)}`;

const counts = (folder: string): boolean => {
  try {
    if (!worktreesNamed("", folder).length) return false;
    const root = projectOf(join(folder, "x"));
    if (!root) return false;
    try {
      return readFormat(root) >= 2;
    } catch {
      return true;
    }
  } catch {
    return true;
  }
};

const countCache = new Map<string, boolean>();
const countsFor = (folder: string): boolean => {
  const key = samePath(folder);
  let value = countCache.get(key);
  if (value === undefined) {
    value = counts(folder);
    countCache.set(key, value);
  }
  return value;
};

const fail = (folder: string, e: unknown): never => {
  const project = resolve(process.env.CLAUDE_PROJECT_DIR || folder);
  let read = false;
  try {
    read = worktreesNamed("", folder).some((w) => sharesRepository(w, project));
  } catch {
    read = false;
  }
  if (countsFor(read ? folder : project)) {
    console.error(unchecked(folder, e));
    process.exit(2);
  }
  process.exit(0);
};

let input!: { cwd?: string; tool_input?: { command?: unknown }; duration_ms?: number };
try {
  input = JSON.parse(await Bun.stdin.text());
} catch (e) {
  fail(resolve(process.cwd()), e);
}

let cwd = resolve(process.cwd());
try {
  cwd = resolve(input.cwd ?? process.cwd());
  const project = resolve(process.env.CLAUDE_PROJECT_DIR || cwd);
  const began = Date.now() - performance.now();
  const since = began - (input.duration_ms ?? 0) - 500;
  const command = input.tool_input?.command;
  if (typeof command !== "string") process.exit(0);
  const candidates = worktreesNamed(command, cwd);
  if (!candidates.length) process.exit(0);
  let readWorktrees: string[] = [];
  const shared = new Map<string, boolean>();
  const mayAsk = (dir: string): boolean => {
    const key = samePath(dir);
    let answer = shared.get(key);
    if (answer === undefined) {
      answer = sharesRepository(dir, project);
      shared.set(key, answer);
    }
    return answer;
  };

  type Task = { files: Set<string>; rows: string[] };
  type Group = { worktrees: Set<string>; tasks: Task[] };
  const groups = new Map<string, Group>();
  const failureOf = new Map<string, { folder: string; error: unknown }>();
  const record = (worktree: string, e: unknown) => {
    const key = resolve(worktree);
    if (!failureOf.has(key)) failureOf.set(key, { folder: worktree, error: e });
  };

  try {
    for (const worktree of candidates) if (sharesRepository(worktree, project)) readWorktrees.push(worktree);
  } catch (e) {
    readWorktrees = [];
    record(project, e);
  }

  for (const worktree of readWorktrees) {
    let changes: ReturnType<typeof changedSince>;
    try {
      changes = changedSince(worktree, since, began, [...RELEASE_BUMP_FILES]);
    } catch (e) {
      record(worktree, e);
      continue;
    }
    const paths = new Set<string>();
    for (const item of changes) for (const f of item.files) paths.add(f.path);
    if (paths.size > 1000) {
      record(worktree, new Error("more than 1,000 files changed"));
      continue;
    }
    for (const [index, item] of changes.entries()) {
      const rows = new Map<string, string[]>();
      for (const row of item.rows) {
        const tab = row.line.indexOf("\t");
        const letter = row.line.slice(0, tab);
        const path = row.line.slice(tab + 1);
        const abs = resolve(worktree, path);
        let root: string | undefined;
        try {
          root = projectOf(abs, mayAsk);
        } catch (e) {
          record(worktree, e);
          continue;
        }
        if (!root) continue;
        const rel = toPosix(relative(root, abs));
        if (index === 0) {
          const recent = item.files.some((f) => f.path === path && f.at >= since);
          const bump = RELEASE_BUMP_FILES.has(rel) || /^\.changeset\/[^/]+\.md$/.test(rel);
          if (!recent && !bump) continue;
        }
        let list = rows.get(root);
        if (!list) rows.set(root, (list = []));
        list.push(letter + "\t" + rel);
      }
      const files = new Map<string, Set<string>>();
      for (const f of item.files) {
        const abs = resolve(worktree, f.path);
        let root: string | undefined;
        try {
          root = projectOf(abs, mayAsk);
        } catch (e) {
          record(worktree, e);
          continue;
        }
        if (!root) continue;
        const rel = toPosix(relative(root, abs));
        if (!gated(rel)) continue;
        let set = files.get(root);
        if (!set) files.set(root, (set = new Set()));
        set.add(rel);
      }
      for (const [root, set] of files) {
        let group = groups.get(root);
        if (!group) groups.set(root, (group = { worktrees: new Set(), tasks: [] }));
        group.worktrees.add(worktree);
        group.tasks.push({ files: set, rows: rows.get(root) ?? [] });
      }
    }
  }

  type Row = { file: string; text: string };
  const fails: { root: string; rows: Row[] }[] = [];
  const warns: { root: string; rows: Row[] }[] = [];
  for (const root of [...groups.keys()].sort()) {
    const group = groups.get(root)!;
    const results = new Map<string, { fails: string[]; warns: string[] }>();
    try {
      const pin = readFormat(root);
      const state = chainState(root);
      for (const task of group.tasks) {
        for (const file of task.files) {
          const g = gate(commitRefusals(root, task.rows, [file], state), pin);
          let result = results.get(file);
          if (!result) results.set(file, (result = { fails: [], warns: [] }));
          result.fails.push(...g.fails);
          result.warns.push(...g.warnings);
        }
      }
    } catch (e) {
      for (const worktree of group.worktrees) record(worktree, e);
      continue;
    }
    const rf: Row[] = [];
    const rw: Row[] = [];
    for (const file of [...results.keys()].sort()) {
      const result = results.get(file)!;
      const failText = [...new Set(result.fails)].join("\n");
      const warnText = [...new Set(result.warns)].join("\n");
      if (failText) rf.push({ file, text: failText });
      if (warnText) rw.push({ file, text: warnText });
    }
    if (rf.length) fails.push({ root, rows: rf });
    if (rw.length) warns.push({ root, rows: rw });
  }

  const failureLines: string[] = [];
  const cwdIsRead = worktreesNamed("", cwd).some((w) => readWorktrees.some((r) => samePath(w) === samePath(r)));
  const anchor = cwdIsRead ? cwd : project;
  for (const { folder, error } of failureOf.values()) {
    if (countsFor(anchor) || countsFor(folder)) failureLines.push(unchecked(folder, error));
  }

  const STOP = "Stop writing code now and leave the files as they are. Do first what each line asks: a spec or a request is shown to the owner and waits for the approval, and only the owner approves. If the owner or another session changed a file, leave it and go on.";
  const shown = (rows: Row[]) => [...rows.slice(0, 10).map((r) => r.text), ...(rows.length > 10 ? ["and " + (rows.length - 10) + " more files"] : [])];
  const parts: string[] = [];
  if (failureLines.length) parts.push(failureLines.join("\n"));
  for (const b of fails) parts.push("Scriptorium: the gate refuses these changes. A shell command made them in " + toPosix(b.root) + ":\n" + shown(b.rows).join("\n"));
  if (fails.length) parts.push(STOP);
  for (const b of warns) parts.push("Scriptorium warning, nothing to do now. A shell command made these changes in " + toPosix(b.root) + ":\n" + shown(b.rows).join("\n"));
  if (parts.length) console.error(parts.join("\n\n"));
  if (failureLines.length || fails.length) process.exit(2);
} catch (e) {
  fail(cwd, e);
}
