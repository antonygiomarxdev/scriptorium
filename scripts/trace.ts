#!/usr/bin/env bun
// Traceability scan (L-14): "covers: [slice/]FRD-NN/ID" tags in test files against the ids FRDs define.
//   bun scripts/trace.ts <docs root> <test dir>...     exit 0 pass, 1 fail ("FAIL <reason>"), 2 usage or unreadable path
import { readFileSync, readdirSync, existsSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { kindOf } from "./kinds.ts";
import { toPosix } from "./paths.ts";
import { gate, readFormat } from "./format.ts";

export type Tag = { file: string; slice?: string; frd: string; id: string };

const ROW = /^\|\s*((?:EX|DT|ST|INV)-\d+)\s*\|/;
const WAIVER = /^\s*(?:[-*]\s+)?uncovered:\s*((?:EX|DT|ST|INV)-\d+)\b[ \t]*(.*)$/;
const TAG = /covers:\s*(?:([a-z][\w-]*)\/)?(FRD-\d+)\/((?:EX|DT|ST|INV)-\d+)\b/g;
const PROPERTY = new RegExp(TAG.source.replace("covers:", "property:"), "g"); // SPEC-02-8: a property tag is never coverage

// EX, DT, ST and INV ids defined as table rows.
export function frdIds(text: string): string[] {
  const ids: string[] = [];
  for (const line of text.split(/\r?\n/)) {
    const m = ROW.exec(line);
    if (m) ids.push(m[1]!);
  }
  return ids;
}

// id -> reason ("" when the waiver gives none). The waiver is a line of the FRD: "uncovered: EX-3 <reason>".
export function waivers(text: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const line of text.split(/\r?\n/)) {
    const m = WAIVER.exec(line);
    if (m) out[m[1]!] = m[2]!.trim();
  }
  return out;
}

function walk(dir: string, out: string[]): void {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (e.name === "node_modules" || e.name === ".git") continue;
    const p = join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (statSync(p).size < 1_000_000) out.push(p); // shortcut: binary files are read as text and simply match nothing
  }
}

export const scanTags = (...dirs: string[]): Tag[] => scan(TAG, dirs);
export const scanProperty = (...dirs: string[]): Tag[] => scan(PROPERTY, dirs);

function scan(re: RegExp, dirs: string[]): Tag[] {
  const files: string[] = [];
  for (const d of dirs) walk(d, files);
  const tags: Tag[] = [];
  for (const file of files.sort()) {
    // readdir order differs between Windows and Linux
    const text = readFileSync(file, "utf8");
    for (const m of text.matchAll(re)) tags.push({ file, slice: m[1], frd: m[2]!, id: m[3]! });
  }
  return tags;
}

type Frd = { slice: string; frd: string; path: string; approved: boolean; superseded: boolean; ids: string[]; waive: Record<string, string> };

function loadFrds(docsRoot: string): Frd[] {
  const out: Frd[] = [];
  for (const s of readdirSync(docsRoot, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    const dir = join(docsRoot, s.name, "frd");
    if (!s.isDirectory() || !existsSync(dir)) continue;
    for (const f of readdirSync(dir).sort()) {
      if (kindOf(s.name + "/frd/" + f) !== "FRD") continue; // the one kind rule decides what an FRD file is
      const m = /^(FRD-\d+)-/.exec(f)!;
      const path = join(dir, f),
        text = readFileSync(path, "utf8");
      out.push({ slice: s.name, frd: m[1]!, path, approved: /^Status:\s*Approved/m.test(text), superseded: /^Status:\s*Superseded by /m.test(text), ids: frdIds(text), waive: waivers(text) });
    }
  }
  return out;
}

// D-37: the rows each Approved, non-superseded spec quotes in its Rows, with the FRD (a path) it rests on.
// Done is computed by running a command and nothing is written, so trace reads a spec's tags instead: see traceFails.
type QuotingSpec = { frd: string; ids: Set<string>; name: string; fix: boolean };
function quotingSpecs(docsRoot: string): QuotingSpec[] {
  const out: QuotingSpec[] = [];
  for (const s of readdirSync(docsRoot, { withFileTypes: true })) {
    const dir = join(docsRoot, s.name, "specs");
    if (!s.isDirectory() || !existsSync(dir)) continue;
    for (const f of readdirSync(dir)) {
      if (kindOf(s.name + "/specs/" + f) !== "SPEC") continue;
      const text = readFileSync(join(dir, f), "utf8");
      if (!/^Status:\s*Approved/m.test(text)) continue; // a draft or superseded spec claims no build
      const lines = text.split(/\r?\n/);
      const on = /^Rests on:\s*`?([^\s`]+)/m.exec(lines.slice(0, 20).join("\n"))?.[1];
      if (!on || !/^FRD-\d+-/.test(on.split("/").pop()!)) continue;
      const start = lines.findIndex((x) => /^## Rows\s*$/.test(x));
      const end = start < 0 ? -1 : lines.findIndex((x, i) => i > start && /^## /.test(x));
      const rows = start < 0 ? "" : lines.slice(start + 1, end < 0 ? undefined : end).join("\n");
      const ids = new Set(frdIds(rows));
      if (ids.size) out.push({ frd: resolve(dir, on), ids, name: s.name + "/specs/" + f, fix: /^Fix of:\s*\S/m.test(text) });
    }
  }
  return out;
}

// fails break the run; notes (DT ids nobody tags, and the untagged rows of an approved FRD that no started Approved spec quotes, D-37) are reported only; warnings are format 2 rules under a format 1 pin.
// The pin sits beside docs/.
export function traceFails(docsRoot: string, testDirs: string[], pin = readFormat(dirname(resolve(docsRoot)))): { fails: string[]; notes: string[]; warnings: string[] } {
  const frds = loadFrds(docsRoot),
    specs = quotingSpecs(docsRoot),
    fails: string[] = [],
    notes: string[] = [];
  const covered = new Set<Frd>(),
    hit = new Set<string>();
  for (const t of scanTags(...testDirs)) {
    const name = (t.slice ? t.slice + "/" : "") + t.frd + "/" + t.id,
      at = " in " + t.file;
    const cands = frds.filter((f) => f.frd === t.frd && (!t.slice || f.slice === t.slice));
    if (cands.length > 1) {
      fails.push("ambiguous tag " + name + at + ": write " + cands.map((c) => c.slice + "/" + t.frd + "/" + t.id).join(" or "));
      continue;
    }
    const f = cands[0];
    if (f?.superseded) continue; // L-15: a superseded FRD is out of the chain; its tags are neither dead nor coverage
    if (!f || !f.ids.includes(t.id)) {
      fails.push("[format 2] dead tag " + name + at);
      continue;
    }
    covered.add(f);
    hit.add(f.path + "|" + t.id);
  }
  for (const f of frds.filter((x) => !x.superseded)) {
    const name = (id: string) => f.frd + "/" + id;
    for (const [id, why] of Object.entries(f.waive)) {
      if (!f.ids.includes(id)) fails.push("waiver for an id the FRD does not define: " + name(id));
      else if (!why) fails.push("waiver without a reason: " + name(id));
    }
    // D-42: once an Approved spec rests on this FRD and every such spec is built (each row it quotes is tagged), an untagged row fails, with no pending note
    const mine = specs.filter((s) => s.frd === resolve(f.path));
    const allBuilt = mine.length > 0 && mine.every((s) => [...s.ids].every((o) => hit.has(f.path + "|" + o)));
    for (const id of f.ids) {
      if (hit.has(f.path + "|" + id) || f.waive[id] !== undefined) continue;
      if (id.startsWith("DT-")) notes.push("untagged: " + name(id) + " (" + relative(docsRoot, f.path) + ")");
      else if (f.approved) {
        const where = name(id) + " (" + relative(docsRoot, f.path) + ")";
        // D-37: an untagged row is pending, a NOTE, unless an Approved spec that quotes it is started: at least one other row it quotes carries a tag
        if (allBuilt) {
          fails.push("[format 6] uncovered: " + where);
          continue;
        }
        const started = specs.some((s) => s.frd === resolve(f.path) && s.ids.has(id) && [...s.ids].some((o) => o !== id && hit.has(f.path + "|" + o)));
        if (started) fails.push("[format 2] uncovered: " + where);
        else notes.push("pending: " + where + ", not built yet: no started Approved spec quotes it");
      }
    }
  }
  // SPEC-02-8 (D-51): a built spec with a "Fix of:" line needs a property tag on one of its rows
  const props = scanProperty(...testDirs);
  for (const sp of specs.filter((x) => x.fix)) {
    const f = frds.find((x) => resolve(x.path) === sp.frd);
    if (!f || f.superseded || ![...sp.ids].every((id) => hit.has(f.path + "|" + id))) continue;
    if (!props.some((t) => t.frd === f.frd && (!t.slice || t.slice === f.slice) && sp.ids.has(t.id))) fails.push("[format 6] " + sp.name + ": no property test");
  }
  const g = gate(fails.map(toPosix), pin);
  return { fails: g.fails, notes: notes.map(toPosix), warnings: g.warnings };
}

if (import.meta.main) {
  const [root, ...dirs] = process.argv.slice(2);
  if (!root || !dirs.length || ![root, ...dirs].every((p) => existsSync(p))) {
    console.error("usage: bun scripts/trace.ts <docs root> <test dir>... (every path must exist)");
    process.exit(2);
  }
  const { fails, notes, warnings } = traceFails(root, dirs);
  for (const n of notes) console.log("NOTE " + n);
  for (const w of warnings) console.log(w);
  for (const f of fails) console.log("FAIL " + f);
  process.exit(fails.length ? 1 : 0);
}

// SPEC-01-3: "<FRD> <test file>: <ids it tags>" per FRD and file, then "<FRD>: <n> untagged" per approved FRD (non-DT rows with no tag and no waiver).
export function traceReport(docsRoot: string, testDirs: string[]): string[] {
  const frds = loadFrds(docsRoot).filter((f) => !f.superseded),
    per = new Map<Frd, Map<string, Set<string>>>();
  for (const t of scanTags(...testDirs)) {
    const cands = frds.filter((f) => f.frd === t.frd && (!t.slice || f.slice === t.slice));
    const f = cands.length === 1 ? cands[0]! : undefined; // ambiguous and dead tags are the scan's failures, not report lines
    if (!f || !f.ids.includes(t.id)) continue;
    const files = per.get(f) ?? new Map<string, Set<string>>();
    files.set(t.file, (files.get(t.file) ?? new Set()).add(t.id));
    per.set(f, files);
  }
  const lines: string[] = [];
  for (const [f, files] of per) for (const [file, ids] of files) lines.push(f.frd + " " + toPosix(file) + ": " + [...ids].join(", "));
  for (const f of frds.filter((x) => x.approved)) {
    const tagged = new Set([...(per.get(f)?.values() ?? [])].flatMap((x) => [...x]));
    lines.push(f.frd + ": " + f.ids.filter((id) => !id.startsWith("DT-") && !tagged.has(id) && f.waive[id] === undefined).length + " untagged");
  }
  return lines;
}
