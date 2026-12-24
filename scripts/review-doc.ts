#!/usr/bin/env bun
// The facts of a review of one document, collected from the project and handed to the review door (SPEC-18-8).
import { existsSync, readFileSync, realpathSync, statSync } from "node:fs";
import { homedir } from "node:os";
import { relative, resolve } from "node:path";
import { reviewDoc, type Facts, type Reader } from "../src/review/index.ts";
import { chainStatus, sameNumber } from "./check.ts";
import { STATUS, fingerprint, today } from "./drift.ts";
import { reviewModel } from "./format.ts";
import { lastApproved } from "./history.ts";
import { kindOf } from "./kinds.ts";
import { fromDoc, toPosix } from "./paths.ts";
import { projectFiles } from "./testfiles.ts";

const FOR_APPROVE = "review-doc is for the documents approve takes";
const NOTHING = "nothing changed since the last approval";
const NO_MODEL = "reviewModel is not set in the project configuration";

const onDisk = (p: string): string => (existsSync(p) ? realpathSync.native(p) : p);
const refuse = (line: string) => ({ code: 1 as const, lines: [line] });

// Body of the first "## ...Rows..." section, in any case of letters as checkSpec finds it, up to the next "## " heading.
function rowsSection(text: string): string | undefined {
  const m = /^## .*Rows/im.exec(text);
  return m ? text.slice(m.index + m[0].length).split(/^## /m)[0] : undefined;
}

export async function reviewCommand(doc: string, root: string, reader: Reader): Promise<{ code: 0 | 1; lines: string[] }> {
  // Take the spelling on disk before any lookup, so a path in another case still names its document.
  const rootPath = onDisk(resolve(root));
  const docPath = onDisk(resolve(doc));
  const docRel = toPosix(relative(rootPath, docPath));

  let text: string;
  try {
    if (!docRel.startsWith("docs/") || !statSync(docPath).isFile()) return refuse(FOR_APPROVE);
    text = readFileSync(docPath, "utf8");
  } catch {
    return refuse(FOR_APPROVE);
  }
  const kind = kindOf(docRel.slice("docs/".length));
  if (kind === "REQUEST") return refuse(FOR_APPROVE);
  if (!text.split(/\r?\n/).some((l) => STATUS.test(l))) return refuse(FOR_APPROVE);

  const approved = lastApproved(docPath);
  if (approved !== undefined && fingerprint(approved) === fingerprint(text)) return refuse(NOTHING);

  const model = reviewModel(rootPath);
  if (!model) return refuse(NO_MODEL);

  // The documents the draft rests on, in order, each once, only those that exist.
  const restsOn: string[] = [];
  const seen = new Set<string>();
  const addRest = (p: string | undefined) => {
    if (!p) return;
    const abs = onDisk(resolve(p));
    if (!existsSync(abs)) return;
    const rel = toPosix(relative(rootPath, abs));
    if (seen.has(rel)) return;
    seen.add(rel);
    restsOn.push(rel);
  };
  const d = chainStatus(rootPath).docs.find((x) => toPosix(relative(rootPath, resolve(x.path))) === docRel);
  if (d) {
    addRest(d.parent);
    for (const p of d.also ?? []) addRest(p);
  }
  if (kind === "SPEC") {
    if (!d?.parent) {
      addRest(sameNumber(docPath, "frd"));
      addRest(sameNumber(docPath, "tp"));
    }
    const rows = rowsSection(text);
    const from = rows ? /^Quoted from:\s*`?([^\s`]+)/m.exec(rows)?.[1] : undefined;
    if (from) addRest(fromDoc(docPath, from));
  }

  let files: string[];
  try {
    files = projectFiles(rootPath);
  } catch (err) {
    const e = err as { stderr?: string | Buffer; message?: string };
    const stderr = e.stderr === undefined ? "" : String(e.stderr).trim();
    return refuse(stderr || e.message || String(err));
  }

  const h = homedir();
  const home = existsSync(h) ? [h, realpathSync.native(h)] : [h];
  const facts: Facts = {
    root: rootPath,
    doc: docRel,
    files,
    restsOn,
    approved,
    date: today(),
    fingerprint,
    model,
    home,
  };
  return await reviewDoc(facts, reader);
}
