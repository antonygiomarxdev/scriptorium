#!/usr/bin/env bun
// FRD-04 PostToolUse on Bash: after a shell command, refuse the changed files the gate refuses, in each project of its worktrees.
// Hook input (JSON) arrives on stdin. Exit 2 with the refusal or a failure line; exit 0 when allowed, not a chain project, or format 1 (warning only).
import { join, relative, resolve } from "node:path";
import { changedSince, worktreesNamed } from "../src/shell/index.ts";
import { gate, readFormat } from "./format.ts";
import { chainState } from "./gate.ts";
import { projectOf } from "./hook-doc-check.ts";
import { toPosix } from "./paths.ts";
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

const fail = (folder: string, e: unknown): never => {
  if (counts(folder)) {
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
  const began = Date.now() - performance.now();
  const since = began - (input.duration_ms ?? 0) - 500;
  const worktrees = worktreesNamed("", cwd);
  if (typeof input.tool_input?.command !== "string" || !worktrees.length) process.exit(0);

  type Group = { worktree: string; files: Set<string> };
  const groups = new Map<string, Group>();
  const failureOf = new Map<string, { folder: string; error: unknown }>();
  const record = (worktree: string, e: unknown) => {
    const key = resolve(worktree);
    if (!failureOf.has(key)) failureOf.set(key, { folder: worktree, error: e });
  };

  for (const worktree of worktrees) {
    let changes: ReturnType<typeof changedSince>;
    try {
      changes = changedSince(worktree, since, began, [...RELEASE_BUMP_FILES]);
    } catch (e) {
      record(worktree, e);
      continue;
    }
    for (const item of changes) {
      for (const f of item.files) {
        const abs = resolve(worktree, f.path);
        let root: string | undefined;
        try {
          root = projectOf(abs);
        } catch (e) {
          record(worktree, e);
          continue;
        }
        if (!root) continue;
        const rel = toPosix(relative(root, abs));
        if (!gated(rel)) continue;
        let group = groups.get(root);
        if (!group) groups.set(root, (group = { worktree, files: new Set() }));
        group.files.add(rel);
      }
    }
  }

  type Row = { file: string; text: string };
  const fails: { root: string; rows: Row[] }[] = [];
  const warns: { root: string; rows: Row[] }[] = [];
  for (const root of [...groups.keys()].sort()) {
    const group = groups.get(root)!;
    const rf: Row[] = [];
    const rw: Row[] = [];
    try {
      const pin = readFormat(root);
      const state = chainState(root);
      for (const file of [...group.files].sort()) {
        const g = gate(commitRefusals(root, [], [file], state), pin);
        if (g.fails.length) rf.push({ file, text: g.fails.join("\n") });
        if (g.warnings.length) rw.push({ file, text: g.warnings.join("\n") });
      }
    } catch (e) {
      record(group.worktree, e);
      continue;
    }
    if (rf.length) fails.push({ root, rows: rf });
    if (rw.length) warns.push({ root, rows: rw });
  }

  const failureLines: string[] = [];
  let cwdCounts: boolean | undefined;
  for (const { folder, error } of failureOf.values()) {
    cwdCounts ??= counts(cwd);
    if (cwdCounts || counts(folder)) failureLines.push(unchecked(folder, error));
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
