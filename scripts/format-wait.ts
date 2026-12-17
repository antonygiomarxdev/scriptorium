#!/usr/bin/env bun
// A new format's rules wait for this repository's pin (SPEC-16-1, FRD-16 of chain): a change may add a rule of format N
// above the last release's highest format only when .scriptorium/config.json is pinned at N - 1 or above.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { readFormat } from "./format.ts";

const git = (root: string, ...args: string[]) => execFileSync("git", args, { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });

// The largest N of every format tag in the texts, 0 when none.
// shortcut: comments are read too; exclude them if one ever names a future format
export function highestFormat(texts: string[]): number {
  let max = 0;
  for (const t of texts) for (const m of t.matchAll(/\[format (\d+)\]/g)) max = Math.max(max, Number(m[1]));
  return max;
}

export function formatWait(root: string): { lines: string[]; code: number } {
  let tag: string;
  try {
    tag = git(root, "describe", "--tags", "--abbrev=0", "--match", "v[0-9]*").trim();
  } catch {
    return { lines: ["no earlier release"], code: 0 };
  }
  const ts = (out: string) => out.split(/\r?\n/).filter((p) => p.endsWith(".ts"));
  const now = highestFormat(ts(git(root, "ls-files", "scripts")).map((p) => readFileSync(join(root, p), "utf8")));
  const then = highestFormat(ts(git(root, "ls-tree", "-r", "--name-only", tag, "scripts")).map((p) => git(root, "show", tag + ":" + p)));
  const pin = readFormat(root);
  if (now > then && pin < now - 1) return { lines: ["a rule of format " + now + " needs this repository pinned at " + (now - 1) + " or above; the pin is " + pin + ": migrate first or hold the rule back"], code: 1 };
  return { lines: ["formats: highest " + now + ", last release " + then + ", pin " + pin], code: 0 };
}

if (import.meta.main) {
  const r = formatWait(process.argv[2] ?? ".");
  for (const l of r.lines) (r.code ? console.error : console.log)(l);
  process.exit(r.code);
}
