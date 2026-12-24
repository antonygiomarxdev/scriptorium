// The chain as one value (D-52): nodes for documents, rows, tests and files, each with a hash of its text, and typed edges between them.
// Nothing reads it yet. A quoted row that its parent does not have makes no edge; status still reports it.
import { existsSync, readFileSync, realpathSync, statSync } from "node:fs";
import { basename, dirname, isAbsolute, join, relative, resolve } from "node:path";
import { blockedBy, chainStatus } from "./check.ts";
import { fingerprint } from "./drift.ts";
import { filesRows } from "./gate.ts";
import { kindOf } from "./kinds.ts";
import { fromDoc, toPosix } from "./paths.ts";
import { frdIds, scanTags, waivers } from "./trace.ts";

// frd and spec carry what trace reads of a document (SPEC-01-6); absent on every other node.
export type Node = {
  id: string;
  kind: "doc" | "row" | "test" | "file";
  hash: string;
  frd?: { approved: boolean; superseded: boolean; ids: string[]; waive: Record<string, string> };
  // Node: the id of the FRD the Rows quote, "" when they quote from a document that is not an FRD
  spec?: { approved: boolean; frd: string; quoted: string; ids: string[]; fix: boolean };
};
export type Edge = { from: string; to: string; kind: "restsOn" | "quotes" | "covers" | "names" | "cites" | "needs" | "blockedBy" };

// A row of a table, by the id in its first cell: EX, DT, ST, INV, an FR and a RULE (SPEC-13-1). trace keeps its own narrower `frdIds`.
const ROWID = /^\|\s*((?:EX|DT|ST|INV)-\d+|FR-[A-Z]+-\d+-\d+|RULE-\d+)\s*\|/;
const IDS = /\b(?:(?:EX|DT|ST|INV)-\d+|FR-[A-Z]+-\d+-\d+|RULE-\d+)\b/g;
const rowLines = (text: string): [string, string][] =>
  text.split(/\r?\n/).flatMap((l) => {
    const m = ROWID.exec(l);
    return m ? [[m[1]!, l] as [string, string]] : [];
  });
const section = (text: string, name: string) =>
  text
    .split(/^## /m)
    .find((s) => s.startsWith(name))
    ?.slice(name.length) ?? "";

// The document a spec's Rows quote: the "Quoted from:" line of the Rows section, with the pattern checkSpec holds (SPEC-18-1).
const QUOTED = /^Quoted from:\s*`?([^\s`]+)/m;

// What trace and the built query need of a spec: whether it is approved, the FRD it rests on (an absolute path, "" when it rests on no FRD),
// the id of the FRD its Rows quote ("" when they quote from another kind of document), the ids its Rows quote, and whether it has a Fix of: line.
function specData(path: string, text: string, root: string, idOf: (p: string) => string): NonNullable<Node["spec"]> {
  const lines = text.split(/\r?\n/);
  const on = /^Rests on:\s*`?([^\s`]+)/m.exec(lines.slice(0, 20).join("\n"))?.[1];
  const start = lines.findIndex((x) => /^## Rows\s*$/.test(x));
  const end = start < 0 ? -1 : lines.findIndex((x, i) => i > start && /^## /.test(x));
  const rows = start < 0 ? "" : lines.slice(start + 1, end < 0 ? undefined : end).join("\n");
  const from = QUOTED.exec(rows)?.[1],
    at0 = from ?? on;
  let quoted = "";
  if (at0) {
    const at = fromDoc(path, at0);
    if (existsSync(at)) {
      // the spelling on disk under the root as it was typed: Windows opens a path in another case
      const spelled = join(dirname(path), relative(realpathSync.native(dirname(path)), realpathSync.native(at)));
      quoted = kindOf(toPosix(relative(join(root, "docs"), spelled))) === "FRD" ? idOf(spelled) : "";
    } else if (from) {
      // a Quoted from line that names nothing still gives an id, so no covers edge can match it
      quoted = idOf(at);
    } else quoted = kindOf(toPosix(relative(join(root, "docs"), at))) === "FRD" ? idOf(at) : "";
  }
  return {
    approved: /^Status:\s*Approved/m.test(text),
    frd: on && /^FRD-\d+-/.test(on.split("/").pop()!) ? resolve(dirname(path), on) : "",
    quoted,
    ids: frdIds(rows),
    fix: /^Fix of:\s*\S/m.test(text),
  };
}

export function buildGraph(root: string, testDirs: string[]): { root: string; nodes: Node[]; edges: Edge[]; docs: ReturnType<typeof chainStatus>["docs"]; fails: string[] } {
  const { docs, fails } = chainStatus(root);
  const nodes = new Map<string, Node>(),
    edges = new Map<string, Edge>();
  const idOf = (p: string) => toPosix(isAbsolute(p) ? relative(root, p) : p);
  const node = (id: string, kind: Node["kind"], text: string) => nodes.has(id) || nodes.set(id, { id, kind, hash: fingerprint(text) });
  const edge = (from: string, to: string, kind: Edge["kind"]) => edges.set(from + "|" + to + "|" + kind, { from, to, kind });
  const files = new Map<string, string>(), // file text, read once per build however many specs name it
    fileText = (p: string) => files.get(p) ?? (files.set(p, readFileSync(p, "utf8")), files.get(p)!);
  const text = new Map<string, string>(), // document path -> text, read once
    ids = new Map<string, Set<string>>(); // document id -> the row ids it defines
  for (const d of docs) {
    const t = readFileSync(d.path, "utf8"),
      id = idOf(d.path);
    text.set(resolve(d.path), t);
    node(id, "doc", t);
    const n = nodes.get(id)!;
    if (d.kind === "FRD") n.frd = { approved: /^Status:\s*Approved/m.test(t), superseded: /^Status:\s*Superseded by /m.test(t), ids: frdIds(t), waive: waivers(t) };
    if (d.kind === "SPEC") n.spec = specData(d.path, t, root, idOf);
    ids.set(id, new Set());
    for (const [rid, line] of rowLines(t)) {
      ids.get(id)!.add(rid);
      node(id + "#" + rid, "row", line);
    }
  }
  for (const d of docs) {
    const id = idOf(d.path),
      t = text.get(resolve(d.path))!;
    for (const p of [d.parent, ...(d.also ?? [])]) if (p && text.has(resolve(p))) edge(id, idOf(p), "restsOn");
    // needs: a row names another row of its own document in its text
    for (const [rid, line] of rowLines(t)) for (const other of line.matchAll(IDS)) if (other[0] !== rid && ids.get(id)!.has(other[0])) edge(id + "#" + rid, id + "#" + other[0], "needs");
    if (d.kind !== "SPEC") continue;
    const parent = d.parent && text.has(resolve(d.parent)) ? idOf(d.parent) : undefined;
    if (parent) for (const [rid] of rowLines(section(t, "Rows"))) if (ids.get(parent)!.has(rid)) edge(id, parent + "#" + rid, "quotes");
    for (const f of filesRows(t)) {
      const at = resolve(root, f),
        path = existsSync(at) && statSync(at).isFile() ? fileText(at) : ""; // a folder row has no text
      node(f, "file", path);
      edge(id, f, "names");
    }
  }
  // blockedBy: a spec to each earlier spec of its folder that its Blocked by line names; an invalid name adds none (SPEC-15-4)
  const specDocs = docs.filter((d) => d.kind === "SPEC");
  for (const d of specDocs) {
    const me = /^SPEC-(\d+)-(\d+)/.exec(basename(d.path));
    for (const name of blockedBy(text.get(resolve(d.path))!) ?? []) {
      const m = /^SPEC-(\d+)-(\d+)$/.exec(name);
      const to = m && specDocs.find((o) => dirname(o.path) === dirname(d.path) && (basename(o.path).startsWith(name + "-") || basename(o.path) === name + ".md"));
      if (m && to && me && (Number(m[1]) < Number(me[1]) || (Number(m[1]) === Number(me[1]) && Number(m[2]) < Number(me[2])))) edge(idOf(d.path), idOf(to.path), "blockedBy");
    }
  }
  // cites: a TP names an ADR, a PRD or an FRD names a request (REQ-46 LD-3); the key is "ADR-n" or "REQ-n" from the file name
  const key = (s: string) => /^(ADR|REQ)-0*(\d+)/.exec(s)?.slice(1, 3).join("-");
  const named = new Map(docs.filter((d) => d.kind === "ADR" || d.kind === "REQUEST").map((d) => [key(basename(d.path)), idOf(d.path)] as const));
  // what a document cites: the text of a TP, PRD or FRD; for a spec only its Rests on line and its links (SPEC-01-12)
  const cited = (d: (typeof docs)[number]) => {
    const t = text.get(resolve(d.path))!;
    return d.kind === "SPEC" ? (t.match(/^Rests on:.*$|\]\([^)]*\)/gm) ?? []).join("\n") : t;
  };
  const cite = (from: string, t: string, kinds: string) => {
    for (const m of t.matchAll(/\b(ADR|REQ)-0*(\d+)\b/g)) {
      const to = named.get(m[1] + "-" + m[2]);
      if (to && kinds.includes(m[1]!) && to !== from) edge(from, to, "cites");
    }
  };
  for (const d of docs) {
    if (["TP"].includes(d.kind)) cite(idOf(d.path), cited(d), "ADR");
    if (["PRD", "FRD", "SPEC"].includes(d.kind)) cite(idOf(d.path), cited(d), "REQ");
  }
  // each row of the decision register that names a request cites it
  const reg = join(root, "docs", "DECISIONS.md");
  if (existsSync(reg)) {
    const t = readFileSync(reg, "utf8");
    node("docs/DECISIONS.md", "doc", t);
    for (const l of t.split(/\r?\n/).filter((x) => x.startsWith("|"))) cite("docs/DECISIONS.md", l, "REQ");
  }
  for (const t of scanTags(...testDirs)) {
    const frds = docs.filter((d) => d.kind === "FRD" && new RegExp("(^|/)" + t.frd + "-").test(toPosix(d.path)) && (!t.slice || toPosix(d.path).includes("/" + t.slice + "/")));
    const tid = idOf(t.file);
    node(tid, "test", fileText(t.file));
    for (const f of frds) if (ids.get(idOf(f.path))!.has(t.id)) edge(tid, idOf(f.path) + "#" + t.id, "covers");
  }
  return { root, nodes: [...nodes.values()], edges: [...edges.values()], docs, fails };
}

type Graph = ReturnType<typeof buildGraph>;

// What rests on a row, nearest first and specs before tests before files: the specs that quote it and the tests that tag it, then the files those specs name (SPEC-01-7).
export function impact(g: Pick<Graph, "nodes" | "edges">, id: string): Node[] {
  if (!g.nodes.some((n) => n.id === id)) throw new Error("no such row: " + id);
  const seen = new Map<string, number>([[id, 0]]);
  for (let queue = [id]; queue.length; ) {
    const at = queue.shift()!;
    for (const e of g.edges) {
      const next = (e.kind === "quotes" || e.kind === "covers") && e.to === at ? e.from : e.kind === "names" && e.from === at ? e.to : undefined;
      if (next && !seen.has(next)) seen.set(next, seen.get(at)! + 1), queue.push(next);
    }
  }
  const rank = { doc: 0, test: 1, file: 2, row: 3 };
  return g.nodes.filter((n) => n.id !== id && seen.has(n.id)).sort((a, b) => rank[a.kind] - rank[b.kind] || seen.get(a.id)! - seen.get(b.id)!);
}

// The loose pieces: rows of approved FRDs no spec quotes and no waiver covers, ADRs no TP cites, accepted requests no PRD or FRD cites.
export function orphans(g: Graph): string[] {
  const quoted = new Set(g.edges.filter((e) => e.kind === "quotes").map((e) => e.to)),
    cited = new Set(g.edges.filter((e) => e.kind === "cites").map((e) => e.to)),
    out: string[] = [];
  for (const n of g.nodes) {
    if (n.frd?.approved && !n.frd.superseded) for (const rid of n.frd.ids) if (!quoted.has(n.id + "#" + rid) && n.frd.waive[rid] === undefined) out.push(n.id + "#" + rid + ": quoted by no spec");
  }
  for (const d of g.docs) {
    const id = toPosix(relative(g.root, d.path));
    if (!cited.has(id) && ((d.kind === "ADR" && d.status !== "Superseded") || (d.kind === "REQUEST" && d.approved))) out.push(id + ": cited by no " + (d.kind === "ADR" ? "TP" : "PRD or FRD"));
  }
  return out;
}

// Each cycle of restsOn edges, as the document ids from the repeated one back to it (SPEC-01-8). Depth first, with an in-progress path and a visited set.
export function cycles(g: Pick<Graph, "edges">): string[][] {
  const next = new Map<string, string[]>();
  for (const e of g.edges) if (e.kind === "restsOn") next.set(e.from, [...(next.get(e.from) ?? []), e.to]);
  const done = new Set<string>(),
    found = new Map<string, string[]>(),
    path: string[] = [];
  const visit = (id: string) => {
    const at = path.indexOf(id);
    if (at >= 0) {
      const cycle = [...path.slice(at), id];
      found.set([...new Set(cycle)].sort().join("|"), cycle); // one report per set of documents
      return;
    }
    if (done.has(id)) return;
    path.push(id);
    for (const to of next.get(id) ?? []) visit(to);
    path.pop();
    done.add(id);
  };
  for (const id of next.keys()) visit(id);
  return [...found.values()];
}

// The tests that tag a row of the FRD the spec quotes and the files the spec names (SPEC-01-9, SPEC-18-1).
export function rested(g: Pick<Graph, "nodes" | "edges">, specId: string, rowId: string): { tests: string[]; files: string[] } {
  const quoted = g.nodes.find((n) => n.id === specId)?.spec?.quoted ?? "";
  return {
    tests: g.edges.filter((e) => e.kind === "covers" && e.to === quoted + "#" + rowId).map((e) => e.from),
    files: g.edges.filter((e) => e.kind === "names" && e.from === specId).map((e) => e.to),
  };
}

// True when every id the spec's Rows quote has a covers edge to its row in the FRD those rows quote from (SPEC-18-1); a spec quoting no id, or from no FRD, counts as covered.
export function quotesCovered(g: Pick<Graph, "edges">, spec: Node): boolean {
  const s = spec.spec!;
  if (s.quoted === "" || s.ids.length === 0) return true;
  const covered = new Set(g.edges.filter((e) => e.kind === "covers").map((e) => e.to));
  return s.ids.every((id) => covered.has(s.quoted + "#" + id));
}

// The specs that are built (FRD-01 RULE-10, FRD-02 RULE-8, SPEC-18-1): Approved, resting on an existing parent, and every id their Rows quote tagged in the FRD they quote from; a spec quoting no example id counts as built (REQ-55).
export function builtSpecs(g: Pick<Graph, "nodes" | "edges">): Set<string> {
  const out = new Set<string>();
  for (const n of g.nodes) {
    if (!n.spec?.approved) continue;
    const parent = g.edges.find((e) => e.kind === "restsOn" && e.from === n.id)?.to;
    if (parent && quotesCovered(g, n)) out.add(n.id);
  }
  return out;
}

// The approved specs that are not built: some row they quote has no test tagging it yet. Built specs are history.
function notBuilt(g: Graph): { spec: Node; parent: string }[] {
  const built = builtSpecs(g);
  return g.nodes.flatMap((n) => {
    const parent = n.spec?.approved ? g.edges.find((e) => e.kind === "restsOn" && e.from === n.id)?.to : undefined;
    return parent && !built.has(n.id) ? [{ spec: n, parent }] : [];
  });
}

// The quoted rows of those specs that the FRD they quote no longer has as quoted: gone, or with other text (SPEC-18-1).
export function changedQuotes(g: Graph): { spec: string; id: string }[] {
  const hash = new Map(g.nodes.map((n) => [n.id, n.hash]));
  return notBuilt(g).flatMap(({ spec }) => {
    const quoted = spec.spec!.quoted;
    return spec.spec!.ids.filter((id) => hash.get(spec.id + "#" + id) !== hash.get(quoted + "#" + id)).map((id) => ({ spec: spec.id, id }));
  });
}

// The specs not built, grouped so that two share a group only through a path in their Files tables (SPEC-01-10); each group sorted by id.
export function independent(g: Graph): string[][] {
  const ids = notBuilt(g).map((x) => x.spec.id),
    root = new Map(ids.map((id) => [id, id]));
  const find = (id: string): string => (root.get(id) === id ? id : find(root.get(id)!));
  const owner = new Map<string, string>(); // file -> the first spec that names it
  for (const e of g.edges) {
    if (e.kind !== "names" || !root.has(e.from)) continue;
    const first = owner.get(e.to);
    if (first === undefined) owner.set(e.to, e.from);
    else root.set(find(e.from), find(first));
  }
  const groups = new Map<string, string[]>();
  for (const id of ids) groups.set(find(id), [...(groups.get(find(id)) ?? []), id]);
  return [...groups.values()].map((x) => x.sort()).sort((a, b) => a[0]!.localeCompare(b[0]!));
}

// The ids of the specs not built whose blockers are all built, sorted (SPEC-15-4).
export function ready(g: Graph): string[] {
  const open = new Set(notBuilt(g).map((x) => x.spec.id));
  return [...open].filter((id) => g.edges.every((e) => e.kind !== "blockedBy" || e.from !== id || !open.has(e.to))).sort();
}

// The rows a spec quotes and the rows of that document they name, followed through, in the order of the parent, with the hash of each row node (SPEC-13-1).
export function rowDeps(g: Pick<Graph, "nodes" | "edges">, specId: string): { parent: string; rows: { id: string; hash: string }[] } | undefined {
  const parent = g.edges.find((e) => e.kind === "restsOn" && e.from === specId)?.to;
  if (!parent) return undefined;
  const seen = new Set(g.edges.filter((e) => e.kind === "quotes" && e.from === specId).map((e) => e.to));
  for (const at of seen) for (const e of g.edges) if (e.kind === "needs" && e.from === at) seen.add(e.to); // a Set visits what is added while it is walked
  const rows = g.nodes.filter((n) => seen.has(n.id)).map((n) => ({ id: n.id.slice(parent.length + 1), hash: n.hash }));
  return rows.length ? { parent, rows } : undefined;
}
