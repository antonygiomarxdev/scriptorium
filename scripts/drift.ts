#!/usr/bin/env bun
// Drift: a document's fingerprint, the Approval record written on approval, and the check against it (FRD-01, L-14).
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { chainStatus } from "./check.ts";
import { buildGraph, rowDeps } from "./graph.ts";
import { byId, rowTextAt } from "./history.ts";
import { toPosix } from "./paths.ts";

export const STATUS = /^\**Status:?\**\s*(Draft|Approved)/i;
const APPROVAL = /^Approval: /;
const IGNORED = (l: string) => /^Last change:/.test(l); // the Last change line sits under the Summary, so it is left out wherever it is

// Index of the first line starting "<key>:" (or matching the pattern) above the first "## " heading, or -1.
// A line with that key in the body, or a second one in the header, is not it.
export function headerLine(lines: string[], key: string | RegExp): number {
  const i = lines.findIndex((l) => (typeof key === "string" ? l.startsWith(key + ":") : key.test(l)));
  const h = lines.findIndex((l) => /^## /.test(l));
  return i >= 0 && (h < 0 || i < h) ? i : -1;
}

// The one Links line left out of the fingerprint and the line cap.
export const linksLine = (lines: string[]): number => headerLine(lines, "Links");

// The form fingerprints had before FRD-08: kept so a document approved then still matches until it is approved again.
export function normalizeV1(text: string): string {
  const lines = text.split(/\r?\n/).map((l) => l.replace(/\s+$/, ""));
  const skip = new Set([linksLine(lines), headerLine(lines, STATUS), headerLine(lines, APPROVAL)]); // only the header Status, Approval and Links lines, looked up once
  return lines
    .filter((l, i) => !IGNORED(l) && !skip.has(i))
    .join("\n")
    .trim();
}

// Formatting is not drift: runs of spaces collapse, blank lines drop and a table separator row has one form.
function collapse(text: string): string {
  return text
    .split("\n")
    .map((l) => l.replace(/ {2,}/g, " "))
    .filter((l) => l.trim() !== "")
    .map((l) =>
      /^\s*\|[\s:|-]*-[\s:|-]*\|\s*$/.test(l)
        ? "|" +
          l
            .trim()
            .slice(1, -1)
            .split("|")
            .map(() => "---")
            .join("|") +
          "|"
        : l,
    )
    .join("\n");
}

export const today = (): string => new Date().toISOString().slice(0, 10);

// The current form: the V1 rules, then formatting collapse, with the header Blocked by line left out (SPEC-15-1).
export function normalize(text: string): string {
  const lines = text.split(/\r?\n/);
  const b = headerLine(lines, "Blocked by"); // the header Blocked by line is not part of the fingerprint (SPEC-15-1)
  return collapse(normalizeV1(b < 0 ? text : lines.filter((_, i) => i !== b).join("\n")));
}

// The form before the Blocked by line was left out: the V1 rules and formatting collapse.
export function normalizeV2(text: string): string {
  return collapse(normalizeV1(text));
}

const hash = (s: string): string => createHash("sha256").update(s).digest("base64url").slice(0, 12);
export const fingerprint = (text: string): string => hash(normalize(text));
export const fingerprintV1 = (text: string): string => hash(normalizeV1(text));
export const fingerprintV2 = (text: string): string => hash(normalizeV2(text));
// A stored fingerprint matches the text under the current form, the form before SPEC-15-1, or V1.
export const same = (stored: string | undefined, text: string): boolean => stored === fingerprint(text) || stored === fingerprintV2(text) || stored === fingerprintV1(text);

const read = (p: string) => readFileSync(p, "utf8");
const rel = (from: string, to: string) => toPosix(relative(dirname(from), to));

// The documents a document rests on, as chainStatus sees them (existing files only).
export function parents(docPath: string, root: string, docs = chainStatus(root).docs): string[] {
  const d = docs.find((x) => resolve(x.path) === resolve(docPath));
  return [d?.parent, ...(d?.also ?? [])].filter((p): p is string => !!p && existsSync(p));
}

type Record = { content: string; parents: Map<string, string>; rows: Map<string, [string, string][]> }; // rows: parent path -> the [id, hash] of each row listed

function parseApproval(line: string | undefined): Record | undefined {
  if (!line || !APPROVAL.test(line)) return undefined;
  const [first, ...rest] = line.slice("Approval: ".length).trim().split(/;\s*/);
  const content = first.match(/^content (\S+)$/)?.[1];
  if (!content) return undefined;
  const ps = new Map<string, string>(),
    rows = new Map<string, [string, string][]>();
  for (const r of rest) {
    const m = r.match(/^rests on (\S+) (\S+)$/);
    if (m) ps.set(m[1], m[2]);
    const w = r.match(/^rows (\S+) (\S+)$/);
    if (w)
      rows.set(
        w[1],
        w[2].split(",").map((x) => x.split("=") as [string, string]),
      );
  }
  return { content, parents: ps, rows };
}

const record = (content: string, ps: [string, string][], rows = "") => "Approval: content " + content + (rows || ps.map(([p, h]) => "; rests on " + p + " " + h).join(""));
const parentHashes = (docPath: string, root: string): [string, string][] => parents(docPath, root).map((p) => [rel(docPath, p), fingerprint(read(p))]);

// SPEC-13-1: a spec's record lists the rows it quotes and the rows those name, not the whole parent; "" for any other document.
function specRows(docPath: string, root: string, d?: { kind: string; parent?: string }, graph?: ReturnType<typeof buildGraph>): string {
  if (d?.kind !== "SPEC") return "";
  const deps = rowDeps(graph ?? buildGraph(root, []), toPosix(relative(root, docPath)));
  return deps && d.parent ? "; rows " + rel(docPath, d.parent) + " " + deps.rows.map((x) => x.id + "=" + x.hash).join(",") : "";
}

function lines(text: string) {
  return { eol: text.includes("\r\n") ? "\r\n" : "\n", ls: text.split(/\r?\n/) };
}

// checked: the text that was checked, given only by check.ts
export function approve(docPath: string, root: string, date: string, checked?: string): void {
  const text = read(docPath);
  if (checked !== undefined && text !== checked) throw new Error("no review of this version: run review-doc");
  const { eol, ls } = lines(text);
  const i = ls.findIndex((l) => STATUS.test(l));
  if (i < 0) throw new Error("no Status line");
  const hasRec = APPROVAL.test(ls[i + 1] ?? "");
  const d = chainStatus(root).docs.find((x) => resolve(x.path) === resolve(docPath));
  if (d?.parent && !existsSync(d.parent)) throw new Error("the document it rests on does not exist: " + d.parent);
  ls.splice(i, hasRec ? 2 : 1, "Status: Approved (" + date + ")", record(fingerprint(text), parentHashes(docPath, root), specRows(docPath, root, d)));
  writeFileSync(docPath, ls.join(eol));
}

// Refuses (throws, file untouched) for a draft, a missing record or an edited body; else rewrites only the parent hashes (the row hashes for a spec).
export function clear(docPath: string, root: string): void {
  const text = read(docPath);
  const { eol, ls } = lines(text);
  const i = ls.findIndex((l) => STATUS.test(l));
  if (i < 0 || !/Approved/i.test(ls[i])) throw new Error("not approved: nothing to clear");
  const rec = parseApproval(ls[i + 1]);
  if (!rec) throw new Error("approval record missing: approve it");
  if (!same(rec.content, text)) throw new Error("body changed since approval: approve it again");
  const d = chainStatus(root).docs.find((x) => resolve(x.path) === resolve(docPath));
  ls[i + 1] = record(rec.content, parentHashes(docPath, root), specRows(docPath, root, d)); // a spec gets the row record, whatever form it had
  writeFileSync(docPath, ls.join(eol));
}

// SPEC-13-4: for each row a spec's record lists that differs from the graph or is gone: its id, old text and new text. The old text is the spec's own quote of the row, else the oldest commit of the parent that holds the recorded hash.
export function changes(docPath: string, root: string): string[] {
  const text = read(docPath);
  const { ls } = lines(text);
  const rec = parseApproval(ls[ls.findIndex((l) => STATUS.test(l)) + 1]);
  const graph = buildGraph(root, []);
  const d = graph.docs.find((x) => resolve(x.path) === resolve(docPath));
  if (!rec || !d?.parent || !rec.rows.size) return ["no changed rows"];
  const listed = rec.rows.get(rel(docPath, d.parent)) ?? [];
  const hashes = new Map(graph.nodes.map((n) => [n.id, n.hash]));
  const quoted = byId(
      text
        .split(/^## /m)
        .find((s) => s.startsWith("Rows"))
        ?.slice(4) ?? "",
    ),
    current = byId(read(d.parent));
  const out: string[] = [];
  for (const [id, h] of listed) {
    if (hashes.get(toPosix(relative(root, d.parent)) + "#" + id) === h) continue;
    let old = quoted.get(id);
    try {
      old ??= rowTextAt(d.parent, id, h);
    } catch {} // not a repository, or the file has no history: the old text is simply not found
    out.push(id, old ? "old: " + old : "old text not found", "new: " + (current.get(id) ?? "missing"));
  }
  return out.length ? out : ["no changed rows"];
}

// SPEC-13-5: each approved spec with a whole-parent record that is not suspect gets the row record; the suspect ones are returned untouched. Run once, at any format pin.
export function rowRecordRewrites(root: string): { rewritten: string[]; suspect: string[] } {
  const graph = buildGraph(root, []),
    drifted = new Set(driftReport(root, graph.docs, graph).map((x) => resolve(x.path))),
    out = { rewritten: [] as string[], suspect: [] as string[] };
  for (const d of graph.docs) {
    if (d.kind !== "SPEC" || !d.approved) continue;
    const text = read(d.path),
      { eol, ls } = lines(text),
      i = ls.findIndex((l) => STATUS.test(l)),
      rec = parseApproval(ls[i + 1]);
    if (!rec || rec.rows.size) continue; // no record to rewrite, or already the row form
    if (drifted.has(resolve(d.path))) {
      out.suspect.push(d.path);
      continue;
    }
    ls[i + 1] = record(rec.content, parentHashes(d.path, root), specRows(d.path, root, d, graph));
    if (ls.join(eol) === text) continue; // a spec on a request has no rows to list: nothing changes, nothing to report
    writeFileSync(d.path, ls.join(eol));
    out.rewritten.push(d.path);
  }
  return out;
}

export type Drift = { path: string; cause: "missing" | "body" | "parent"; parent?: string; gone?: boolean };

// Every approved document (not ADR or request) checked against its record. First matching row of the decision table wins.
export function driftReport(root: string, docs = chainStatus(root).docs, graph?: ReturnType<typeof buildGraph>): Drift[] {
  const out: Drift[] = [];
  let hashes: Map<string, string> | undefined; // the row hashes of the graph, built when a spec has a row record
  const rowHash = (id: string) => (hashes ??= new Map((graph ?? buildGraph(root, [])).nodes.map((n) => [n.id, n.hash]))).get(id);
  for (const d of docs) {
    if (!d.approved || d.kind === "ADR" || d.kind === "REQUEST") continue;
    const text = read(d.path);
    const { ls } = lines(text);
    const rec = parseApproval(ls[ls.findIndex((l) => STATUS.test(l)) + 1]);
    if (!rec) {
      out.push({ path: d.path, cause: "missing" });
      continue;
    }
    if (!same(rec.content, text)) {
      out.push({ path: d.path, cause: "body" });
      continue;
    }
    // a spec with a row record is suspect only when a row it lists changed or is gone; any other parent is checked whole
    let hit: Drift | undefined;
    for (const p of parents(d.path, root, docs)) {
      const listed = rec.rows.get(rel(d.path, p));
      if (!listed) {
        if (!same(rec.parents.get(rel(d.path, p)), read(p))) hit = { path: d.path, cause: "parent", parent: rel(d.path, p) };
      } else {
        for (const [id, h] of listed) {
          const now = rowHash(toPosix(relative(root, p)) + "#" + id);
          if (now !== h) hit = { path: d.path, cause: "parent", parent: rel(d.path, p) + "#" + id, gone: now === undefined };
          if (hit) break;
        }
      }
      if (hit) break;
    }
    if (hit) out.push(hit);
  }
  return out;
}

// A missing record is a warning only, so projects approved before records existed keep passing.
export function driftFails(root: string, docs?: ReturnType<typeof chainStatus>["docs"], graph?: ReturnType<typeof buildGraph>): { fails: string[]; warnings: string[] } {
  const r = driftReport(root, docs, graph);
  return {
    fails: r.filter((x) => x.cause !== "missing").map((x) => x.path + ": " + (x.cause === "body" ? "body changed since approval: approve it again" : "suspect: " + x.parent + (x.gone ? " is missing" : " changed") + " since approval: clear or approve it again")),
    warnings: r.filter((x) => x.cause === "missing").map((x) => x.path + ": approved without an Approval line; approve it again to record one"),
  };
}

// Gives each spec file that has no header "Blocked by:" line one, "Blocked by: none", under its Fix of: line or else its Rests on: line; returns the paths it changed and lists in `skipped` the files with neither line (SPEC-01-8).
export function backfillBlockedBy(root: string, skipped: string[] = []): string[] {
  const changed: string[] = [];
  for (const pattern of ["docs/*/specs/SPEC-*.md", "examples/**/specs/SPEC-*.md", "test/fixtures/**/specs/SPEC-*.md"]) {
    for (const f of new Bun.Glob(pattern).scanSync({ cwd: root })) {
      const path = resolve(root, f),
        { eol, ls } = lines(read(path));
      if (headerLine(ls, "Blocked by") >= 0) continue;
      const fix = headerLine(ls, "Fix of"),
        at = fix >= 0 ? fix : headerLine(ls, "Rests on");
      if (at < 0) {
        skipped.push(path);
        continue;
      }
      // A spec approved under the frozen V1 fingerprint has the Blocked by line in its hash: the content is unchanged, so its token moves to the new fingerprint.
      const old = ls.join(eol),
        ap = headerLine(ls, APPROVAL),
        stored = ap >= 0 ? /^Approval: content ([^;\s]+)/.exec(ls[ap]!)?.[1] : undefined;
      ls.splice(at + 1, 0, "Blocked by: none");
      let out = ls.join(eol);
      if (stored && stored !== fingerprint(old) && stored === fingerprintV1(old)) {
        const k = headerLine(ls, APPROVAL);
        ls[k] = ls[k]!.replace(/^(Approval: content )[^;\s]+/, "$1" + fingerprint(out));
        out = ls.join(eol);
      }
      writeFileSync(path, out);
      changed.push(path);
    }
  }
  return changed.sort();
}

if (import.meta.main) {
  const [cmd, path, root = process.cwd()] = process.argv.slice(2);
  if (!["approve", "clear", "check", "changes", "rewrite-records", "backfill-blocked-by"].includes(cmd ?? "") || (!path && cmd !== "rewrite-records" && cmd !== "backfill-blocked-by")) {
    console.error("usage: bun scripts/drift.ts approve|clear|check|changes <path> [root] | rewrite-records [root] | backfill-blocked-by [root]");
    process.exit(2);
  }
  if (cmd === "approve") {
    // check.ts approve holds the refusals: run it with the same arguments.
    const r = Bun.spawnSync([process.execPath, ...process.execArgv, join(dirname(import.meta.path), "check.ts"), ...process.argv.slice(2)], { stdio: ["inherit", "inherit", "inherit"] });
    process.exit(r.exitCode ?? 1);
  }
  try {
    if (cmd === "backfill-blocked-by") {
      const skipped: string[] = [];
      for (const p of backfillBlockedBy(path ?? process.cwd(), skipped)) console.log(toPosix(p));
      for (const p of skipped) console.error("skipped (no Fix of: or Rests on: line): " + toPosix(p));
    } else if (cmd === "rewrite-records") {
      const done = rowRecordRewrites(path ?? process.cwd());
      for (const p of done.rewritten) console.log("rewritten: " + toPosix(p));
      for (const p of done.suspect) console.log("left as it is: " + toPosix(p) + " (suspect: clear or approve it)");
    } else if (cmd === "clear") clear(path, root);
    else if (cmd === "changes") console.log(changes(path, root).join("\n"));
    else {
      const { fails, warnings } = driftFails(root);
      const mine = (m: string) => resolve(m.split(": ")[0]) === resolve(path);
      for (const w of warnings.filter(mine)) console.log("warning: " + w);
      const f = fails.filter(mine);
      f.forEach((m) => console.error(m));
      process.exit(f.length ? 1 : 0);
    }
  } catch (e) {
    console.error((e as Error).message);
    process.exit(1);
  }
}
