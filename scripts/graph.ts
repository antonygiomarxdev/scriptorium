// The chain as one value (D-52): nodes for documents, rows, tests and files, each with a hash of its text, and typed edges between them.
// Nothing reads it yet. A quoted row that its parent does not have makes no edge; status still reports it.
import { existsSync, readFileSync } from "node:fs";
import { isAbsolute, relative, resolve } from "node:path";
import { chainStatus } from "./check.ts";
import { fingerprint } from "./drift.ts";
import { filesRows } from "./gate.ts";
import { toPosix } from "./paths.ts";
import { frdIds, scanTags } from "./trace.ts";

export type Node = { id: string; kind: "doc" | "row" | "test" | "file"; hash: string };
export type Edge = { from: string; to: string; kind: "restsOn" | "quotes" | "covers" | "names" | "cites" };

const rowLines = (text: string): [string, string][] => text.split(/\r?\n/).flatMap((l) => frdIds(l).map((id): [string, string] => [id, l]));
const section = (text: string, name: string) => text.split(/^## /m).find((s) => s.startsWith(name))?.slice(name.length) ?? "";

export function buildGraph(root: string, testDirs: string[]): { nodes: Node[]; edges: Edge[]; docs: ReturnType<typeof chainStatus>["docs"] } {
  const { docs } = chainStatus(root);
  const nodes = new Map<string, Node>(),
    edges = new Map<string, Edge>();
  const idOf = (p: string) => toPosix(isAbsolute(p) ? relative(root, p) : p);
  const node = (id: string, kind: Node["kind"], text: string) => nodes.has(id) || nodes.set(id, { id, kind, hash: fingerprint(text) });
  const edge = (from: string, to: string, kind: Edge["kind"]) => edges.set(from + "|" + to + "|" + kind, { from, to, kind });
  const text = new Map<string, string>(), // document path -> text, read once
    ids = new Map<string, Set<string>>(); // document id -> the row ids it defines
  for (const d of docs) {
    const t = readFileSync(d.path, "utf8"),
      id = idOf(d.path);
    text.set(resolve(d.path), t);
    node(id, "doc", t);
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
    if (d.kind !== "SPEC") continue;
    const parent = d.parent && text.has(resolve(d.parent)) ? idOf(d.parent) : undefined;
    if (parent) for (const [rid] of rowLines(section(t, "Rows"))) if (ids.get(parent)!.has(rid)) edge(id, parent + "#" + rid, "quotes");
    for (const f of filesRows(t)) {
      const path = existsSync(resolve(root, f)) ? readFileSync(resolve(root, f), "utf8") : "";
      node(f, "file", path);
      edge(id, f, "names");
    }
  }
  for (const t of scanTags(...testDirs)) {
    const frds = docs.filter((d) => d.kind === "FRD" && new RegExp("(^|/)" + t.frd + "-").test(toPosix(d.path)) && (!t.slice || toPosix(d.path).includes("/" + t.slice + "/")));
    const tid = idOf(t.file);
    node(tid, "test", readFileSync(t.file, "utf8"));
    for (const f of frds) if (ids.get(idOf(f.path))!.has(t.id)) edge(tid, idOf(f.path) + "#" + t.id, "covers");
  }
  return { nodes: [...nodes.values()], edges: [...edges.values()], docs };
}
