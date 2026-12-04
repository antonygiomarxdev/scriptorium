// The chain as one value (D-52): nodes for documents, rows, tests and files, each with a hash of its text, and typed edges between them.
// Nothing reads it yet. A quoted row that its parent does not have makes no edge; status still reports it.
import { existsSync, readFileSync, statSync } from "node:fs";
import { dirname, isAbsolute, relative, resolve } from "node:path";
import { chainStatus } from "./check.ts";
import { fingerprint } from "./drift.ts";
import { filesRows } from "./gate.ts";
import { toPosix } from "./paths.ts";
import { frdIds, scanTags, waivers } from "./trace.ts";

// frd and spec carry what trace reads of a document (SPEC-01-6); absent on every other node.
export type Node = {
  id: string;
  kind: "doc" | "row" | "test" | "file";
  hash: string;
  frd?: { approved: boolean; superseded: boolean; ids: string[]; waive: Record<string, string> };
  spec?: { approved: boolean; frd: string; ids: string[]; fix: boolean };
};
export type Edge = { from: string; to: string; kind: "restsOn" | "quotes" | "covers" | "names" | "cites" };

const rowLines = (text: string): [string, string][] => text.split(/\r?\n/).flatMap((l) => frdIds(l).map((id): [string, string] => [id, l]));
const section = (text: string, name: string) => text.split(/^## /m).find((s) => s.startsWith(name))?.slice(name.length) ?? "";

// What trace needs of a spec: whether it is approved, the FRD it rests on (an absolute path, "" when it rests on no FRD), the ids its Rows quote, and whether it has a Fix of: line.
function specData(path: string, text: string): NonNullable<Node["spec"]> {
  const lines = text.split(/\r?\n/);
  const on = /^Rests on:\s*`?([^\s`]+)/m.exec(lines.slice(0, 20).join("\n"))?.[1];
  const start = lines.findIndex((x) => /^## Rows\s*$/.test(x));
  const end = start < 0 ? -1 : lines.findIndex((x, i) => i > start && /^## /.test(x));
  const rows = start < 0 ? "" : lines.slice(start + 1, end < 0 ? undefined : end).join("\n");
  return {
    approved: /^Status:\s*Approved/m.test(text),
    frd: on && /^FRD-\d+-/.test(on.split("/").pop()!) ? resolve(dirname(path), on) : "",
    ids: frdIds(rows),
    fix: /^Fix of:\s*\S/m.test(text),
  };
}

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
    const n = nodes.get(id)!;
    if (d.kind === "FRD") n.frd = { approved: /^Status:\s*Approved/m.test(t), superseded: /^Status:\s*Superseded by /m.test(t), ids: frdIds(t), waive: waivers(t) };
    if (d.kind === "SPEC") n.spec = specData(d.path, t);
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
      const at = resolve(root, f), path = existsSync(at) && statSync(at).isFile() ? readFileSync(at, "utf8") : ""; // a folder row has no text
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
