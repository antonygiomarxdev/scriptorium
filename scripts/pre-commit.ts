#!/usr/bin/env bun
// L-12 layer 2: the same document checks on staged documents, for any agent or person. Exit 1 blocks the commit.
// Does nothing in a project without docs/PRODUCT.md.
// Install once per clone, from the project root (Git needs an executable file named pre-commit):
//   printf '#!/bin/sh\nexec bun "<path to scriptorium>/scripts/pre-commit.ts"\n' > .git/hooks/pre-commit && chmod +x .git/hooks/pre-commit
// Or keep that two-line file in a folder of your own and run: git config core.hooksPath <folder>
// CI runs the whole of one project: bun scripts/pre-commit.ts --all <root>   (root holds docs/)
// shortcut: reads the working-tree file, not the staged blob; stage everything you mean to commit.
import { existsSync, readdirSync } from "node:fs";
import { join, relative } from "node:path";
import { isChainProject, runDocChecks, runStatus, runTrace, splitDocPath } from "./hook-doc-check.ts";
import { CONFIG, gate, readFormat } from "./format.ts";
import { chainState, gateFile } from "./gate.ts";
import { reworkFails } from "./rework.ts";
import { isTest, toPosix } from "./paths.ts";

const git = (args: string[], cwd?: string) =>
  Bun.spawnSync(["git", "-c", "core.quotepath=off", ...args], { cwd })
    .stdout.toString()
    .trim();
const parseNameStatus = (nameStatus: string[]) =>
  nameStatus
    .map((l) => l.split("\t"))
    .filter((c) => c.length >= 2)
    .map((c) => ({ s: c[0]![0]!, ps: c.slice(1).map((p) => toPosix(p)) }));
export const RELEASE_BUMP_FILES = new Set(["package.json", ".claude-plugin/plugin.json", "CHANGELOG.md"]);
// Same exemptions as gate.ts: docs, changesets, tests.
const exempt = (p: string) => p.startsWith("docs/") || p.startsWith(".changeset/") || isTest(p);
// A path that a commit is judged by.
export const gated = (p: string): boolean => !exempt(p) && !p.startsWith(".scriptorium/");
// The texts of gateFile for the staged files, with their [format N] tag.
export function commitRefusals(root: string, rows: string[], files: string[], state?: ReturnType<typeof chainState>): string[] {
  const bump = releaseBump(rows);
  const judged = files.map((f) => toPosix(f)).filter((f) => gated(f) && !(bump && RELEASE_BUMP_FILES.has(f)));
  if (!judged.length) return [];
  const s = state ?? chainState(root);
  return judged.flatMap((f) => gateFile(root, f, s) ?? []);
}
// REQ-52/RB-1: a release bump changes only the version files and deletes a changeset.
export function releaseBump(nameStatus: string[]): boolean {
  const rows = parseNameStatus(nameStatus);
  const bump = (r: { s: string; ps: string[] }) => (r.s === "A" || r.s === "M") && r.ps.every((p) => RELEASE_BUMP_FILES.has(p));
  const gone = (r: { s: string; ps: string[] }) => r.s === "D" && r.ps.length === 1 && /^\.changeset\/[^/]+\.md$/.test(r.ps[0]!);
  return rows.every((r) => bump(r) || gone(r)) && rows.some(gone) && rows.some((r) => bump(r) && r.ps.includes("package.json"));
}
// L-15 Changesets: staged `git diff --name-status` lines; fails a change outside docs/, tests and .changeset/ that stages no new changeset.
export function changesetRule(nameStatus: string[]): string[] {
  if (releaseBump(nameStatus)) return [];
  const rows = parseNameStatus(nameStatus);
  const isChangeset = (r: { s: string; ps: string[] }) => r.s === "A" && /^\.changeset\/(?!README\.md$)[^/]+\.md$/.test(r.ps[0]!);
  // A rename or copy has two paths: code moved into docs/ is still a code change.
  const codePath = rows.flatMap((r) => r.ps).find((p) => !exempt(p));
  if (!codePath || rows.some(isChangeset)) return [];
  return [`[format 2] Changeset missing: ${codePath} is staged without a new .changeset/*.md. Run \`bunx changeset\` (or \`bunx changeset --empty\` when no user notices the change) and stage it.`];
}

const walk = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]));

if (import.meta.main) {
  const all = process.argv[2] === "--all";
  let docs: { root: string; rel: string }[];
  if (all) {
    const root = process.argv[3] ?? ".";
    docs = walk(join(root, "docs"))
      .map((f) => ({ root, rel: toPosix(relative(root, f)) }))
      .filter((d) => d.rel.endsWith(".md"));
  } else {
    const top = git(["rev-parse", "--show-toplevel"]);
    docs = git(["diff", "--cached", "--name-only", "--diff-filter=ACMR"], top)
      .split("\n")
      .filter(Boolean)
      .map((f) => splitDocPath(join(top, f)))
      .filter((d): d is { root: string; rel: string } => !!d && isChainProject(d.root));
  }
  const fails: string[] = [];
  const warnings: string[] = [];
  if (!all) {
    const top = git(["rev-parse", "--show-toplevel"]);
    // Migration is one-way: a staged pin lower than HEAD's fails the commit (no HEAD pin means format 1).
    const pinOf = (blob: string) => {
      try {
        const v = JSON.parse(git(["show", blob], top)).format;
        return typeof v === "number" ? v : 1;
      } catch {
        return 1;
      }
    };
    if (git(["diff", "--cached", "--name-only"], top).split("\n").includes(CONFIG)) {
      const was = pinOf("HEAD:" + CONFIG);
      const now = pinOf(":" + CONFIG);
      if (now < was) fails.push(CONFIG + ": format " + was + " to " + now + ": migration is one-way, the pin only goes up");
    }
    const stagedRows = git(["diff", "--cached", "--name-status", "--diff-filter=ACMRD"], top).split("\n").filter(Boolean);
    if (isChainProject(top)) {
      // a rework queue that fails blocks any commit
      const rw = gate(reworkFails(top), readFormat(top));
      fails.push(...rw.fails);
      warnings.push(...rw.warnings);
      const staged = parseNameStatus(stagedRows)
        .filter((r) => r.s !== "D")
        .map((r) => r.ps[r.ps.length - 1]!);
      const g = gate(commitRefusals(top, stagedRows, staged), readFormat(top));
      fails.push(...g.fails);
      warnings.push(...g.warnings);
    }
    if (existsSync(join(top, ".changeset", "config.json"))) {
      const g = gate(changesetRule(stagedRows), readFormat(top));
      fails.push(...g.fails);
      warnings.push(...g.warnings);
    }
  }
  for (const d of docs) fails.push(...runDocChecks(d.root, d.rel, all));
  for (const root of new Set(docs.map((d) => d.root))) fails.push(...runStatus(root), ...runTrace(root));
  for (const w of warnings) console.log(w);
  if (fails.length) {
    console.error("Scriptorium: commit blocked.\n" + [...new Set(fails)].join("\n"));
    process.exit(1);
  }
  console.log("Scriptorium: " + docs.length + " documents pass");
}
