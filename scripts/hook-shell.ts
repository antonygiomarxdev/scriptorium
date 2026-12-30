#!/usr/bin/env bun
// FRD-04 PostToolUse on Bash: after a shell command, refuse the changed files the gate refuses, in each project of its worktrees.
// Hook input (JSON) arrives on stdin. Exit 2 with the refusal; exit 0 when allowed, not a chain project, or format 1 (warning only).
import { relative, resolve } from "node:path";
import { changedSince, worktreesNamed } from "../src/shell/index.ts";
import { gate, readFormat } from "./format.ts";
import { chainState } from "./gate.ts";
import { projectOf } from "./hook-doc-check.ts";
import { toPosix } from "./paths.ts";
import { commitRefusals, gated, RELEASE_BUMP_FILES } from "./pre-commit.ts";

const input: { cwd?: string; tool_input?: { command?: unknown }; duration_ms?: number } = JSON.parse(await Bun.stdin.text());
const began = Date.now() - performance.now();
const since = began - (input.duration_ms ?? 0) - 500;
const worktrees = worktreesNamed("", resolve(input.cwd ?? process.cwd()));
if (typeof input.tool_input?.command !== "string" || !worktrees.length) process.exit(0);

const groups = new Map<string, Set<string>>();
for (const worktree of worktrees) {
  for (const item of changedSince(worktree, since, began, [...RELEASE_BUMP_FILES])) {
    for (const f of item.files) {
      const abs = resolve(worktree, f.path);
      const root = projectOf(abs);
      if (!root) continue;
      const rel = toPosix(relative(root, abs));
      if (!gated(rel)) continue;
      let set = groups.get(root);
      if (!set) groups.set(root, (set = new Set()));
      set.add(rel);
    }
  }
}

type Row = { file: string; text: string };
const fails: { root: string; rows: Row[] }[] = [];
const warns: { root: string; rows: Row[] }[] = [];
for (const root of [...groups.keys()].sort()) {
  const pin = readFormat(root);
  const state = chainState(root);
  const rf: Row[] = [];
  const rw: Row[] = [];
  for (const file of [...groups.get(root)!].sort()) {
    const g = gate(commitRefusals(root, [], [file], state), pin);
    if (g.fails.length) rf.push({ file, text: g.fails.join("\n") });
    if (g.warnings.length) rw.push({ file, text: g.warnings.join("\n") });
  }
  if (rf.length) fails.push({ root, rows: rf });
  if (rw.length) warns.push({ root, rows: rw });
}

const STOP = "Stop writing code now and leave the files as they are. Do first what each line asks: a spec or a request is shown to the owner and waits for the approval, and only the owner approves. If the owner or another session changed a file, leave it and go on.";
const shown = (rows: Row[]) => [...rows.slice(0, 10).map((r) => r.text), ...(rows.length > 10 ? ["and " + (rows.length - 10) + " more files"] : [])];
const parts: string[] = [];
for (const b of fails) parts.push("Scriptorium: the gate refuses these changes. A shell command made them in " + toPosix(b.root) + ":\n" + shown(b.rows).join("\n"));
if (fails.length) parts.push(STOP);
for (const b of warns) parts.push("Scriptorium warning, nothing to do now. A shell command made these changes in " + toPosix(b.root) + ":\n" + shown(b.rows).join("\n"));
if (parts.length) console.error(parts.join("\n\n"));
if (fails.length) process.exit(2);
