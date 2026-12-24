import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

// The review record of one document: what the reviewer was asked, what they answered and how it ended (FRD-18).
export type ReviewRecord = { content: string; gaps: number; answer: string; model: string; date: string; done?: string; inARow: number };

// The record of a document sits under docs/reviews/, mirroring the path under docs/, with .json in place of .md.
export function recordPath(doc: string): string {
  const p = doc.startsWith("docs/") ? "docs/reviews/" + doc.slice("docs/".length) : doc;
  return p.replace(/\.md$/, "") + ".json";
}

const escapeRegExp = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Every form of each home path: the path as given and, for a drive letter, the Git Bash form (/c/...).
// A trailing slash after a name is dropped; a lone slash has no name before it and stays; empty forms go.
function homeForms(home: string[]): string[] {
  const all: string[] = [];
  for (const h of home) {
    if (!h) continue;
    all.push(h);
    if (/^[A-Za-z]:[\\/]/.test(h)) all.push("/" + h[0]!.toLowerCase() + h.slice(2));
  }
  return all
    .map((f) => f.replace(/[\\/]+$/, "") || f)
    .filter((f) => f.length > 0)
    .sort((a, b) => b.length - a.length);
}

// Replace every appearance of the home folder with <home>, ignoring case and either slash. Masking too much is accepted.
export function mask(text: string, home: string[]): string {
  let out = text;
  for (const form of homeForms(home)) {
    const pattern = form
      .split(/[\\/]+/)
      .map(escapeRegExp)
      .join("[\\\\/]+");
    out = out.replace(new RegExp(pattern, "gi"), () => "<home>");
  }
  return out;
}

export function writeRecord(root: string, doc: string, record: ReviewRecord, home: string[]): void {
  const file = join(root, recordPath(doc));
  mkdirSync(dirname(file), { recursive: true });
  const out = {
    content: record.content,
    gaps: record.gaps,
    answer: mask(record.answer, home),
    model: record.model,
    date: record.date,
    done: record.done === undefined ? undefined : mask(record.done, home),
    inARow: record.inARow,
  };
  writeFileSync(file, JSON.stringify(out, null, 2) + "\n");
}

export function readRecord(root: string, doc: string): ReviewRecord | undefined {
  let raw: unknown;
  try {
    raw = JSON.parse(readFileSync(join(root, recordPath(doc)), "utf8"));
  } catch {
    return undefined;
  }
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return undefined;
  const r = raw as Record<string, unknown>;
  const whole = (v: unknown): v is number => typeof v === "number" && Number.isInteger(v) && v >= 0;
  if (typeof r.content !== "string" || typeof r.answer !== "string" || typeof r.model !== "string" || typeof r.date !== "string") return undefined;
  if (!whole(r.gaps) || !whole(r.inARow)) return undefined;
  if (r.done !== undefined && typeof r.done !== "string") return undefined;
  const out: ReviewRecord = { content: r.content, gaps: r.gaps, answer: r.answer, model: r.model, date: r.date, inARow: r.inARow };
  if (typeof r.done === "string") out.done = r.done;
  return out;
}
