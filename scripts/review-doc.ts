#!/usr/bin/env bun
// The facts of a review of one document, collected from the project and handed to the review door (SPEC-18-8), and the refusals of an approval (SPEC-18-17).
import { existsSync, readFileSync, realpathSync, statSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { basename, relative, resolve } from "node:path";
import { readRecord, reviewDoc, type Facts, type Reader } from "../src/review/index.ts";
import { chainStatus, docStatus, doneCommand, sameNumber } from "./check.ts";
import { STATUS, driftReport, fingerprint, headerLine, same, today } from "./drift.ts";
import { readFormat, reviewModel } from "./format.ts";
import { buildGraph, quotesCovered } from "./graph.ts";
import { lastApproved } from "./history.ts";
import { kindOf } from "./kinds.ts";
import { fromDoc, toPosix } from "./paths.ts";
import { projectFiles, testFiles } from "./testfiles.ts";

const FOR_APPROVE = "review-doc is for the documents approve takes";
const NOTHING = "nothing changed since the last approval";
const NO_MODEL = "reviewModel is not set in the project configuration";
const NO_ONE = "Done when must hold exactly one backticked command";

const onDisk = (p: string): string => (existsSync(p) ? realpathSync.native(p) : p);
// One spelling for every document name: on disk, relative to the root, with forward slashes.
const docName = (root: string, p: string): string => toPosix(relative(onDisk(resolve(root)), onDisk(resolve(p))));
const refuse = (line: string) => ({ code: 1 as const, lines: [line] });

// Body of the first "## ...Rows..." section, in any case of letters as checkSpec finds it, up to the next "## " heading.
function rowsSection(text: string): string | undefined {
  const m = /^## .*Rows/im.exec(text);
  return m ? text.slice(m.index + m[0].length).split(/^## /m)[0] : undefined;
}

// The names of the documents it rests on or quotes, each one once and in order, also those that do not exist.
function restingOn(root: string, name: string, text: string): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  const add = (p: string | undefined) => {
    if (!p) return;
    const rel = docName(root, p);
    if (seen.has(rel)) return;
    seen.add(rel);
    out.push(rel);
  };
  const full = onDisk(resolve(root, name));
  const d = chainStatus(root).docs.find((x) => docName(root, x.path) === name);
  if (d) {
    add(d.parent);
    for (const p of d.also ?? []) add(p);
  }
  const kind = name.startsWith("docs/") ? kindOf(name.slice("docs/".length)) : undefined;
  if (kind === "SPEC") {
    if (!d?.parent) {
      add(sameNumber(full, "frd"));
      add(sameNumber(full, "tp"));
    }
    const rows = rowsSection(text);
    const from = rows ? /^Quoted from:\s*`?([^\s`]+)/m.exec(rows)?.[1] : undefined;
    if (from) add(fromDoc(full, from));
  }
  return out;
}

// Why the done command must not run, or the result of the one that did; undefined when nothing else applies.
async function runDone(root: string, name: string, text: string, approved: string | undefined): Promise<{ refusal: string } | { done: string } | undefined> {
  const spec = name.startsWith("docs/") && kindOf(name.slice("docs/".length)) === "SPEC";
  let run = spec && readFormat(root) >= 2 && headerLine(text.split(/\r?\n/), /^Stays green:\s*\S/) < 0;
  if (run && approved !== undefined) {
    const g = buildGraph(root, testFiles(root));
    const node = g.nodes.find((n) => n.id === name);
    if (node && node.spec && quotesCovered(g, node)) run = false;
  }
  if (!run) return undefined;
  const command = doneCommand(text);
  if (command === undefined) return { refusal: NO_ONE };
  // TEMP and TMP to the real tmp folder: a short Windows name would hide the home folder from the mask.
  const t = realpathSync.native(tmpdir());
  let exit = -1;
  let done: string | undefined;
  try {
    const r = await Bun.$`${{ raw: command }}`
      .cwd(root)
      .quiet()
      .nothrow()
      .env({ ...process.env, TEMP: t, TMP: t });
    exit = r.exitCode;
    if (exit !== 0) done = r.stdout.toString() + r.stderr.toString();
  } catch (err) {
    done = (err as Error).message;
  }
  if (exit === 0) return { refusal: "the done command already passes: " + command };
  return done === undefined ? undefined : { done };
}

export async function reviewCommand(doc: string, root: string, reader: Reader): Promise<{ code: 0 | 1; lines: string[] }> {
  // Take the spelling on disk before any lookup, so a path in another case still names its document.
  const rootPath = onDisk(resolve(root));
  const docPath = onDisk(resolve(doc));
  const docRel = docName(rootPath, docPath);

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

  const ran = await runDone(rootPath, docRel, text, approved);
  if (ran && "refusal" in ran) return refuse(ran.refusal);
  const done = ran && "done" in ran ? ran.done : undefined;

  // The documents the draft rests on, in order, each once, only those that exist.
  const restsOn = restingOn(rootPath, docRel, text).filter((rel) => existsSync(resolve(rootPath, rel)));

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
    done,
  };
  return await reviewDoc(facts, reader);
}

// Why the document may not be approved, judged on text, or undefined when it may.
export async function approvalRefusal(doc: string, root: string, text: string): Promise<string | undefined> {
  const rootPath = onDisk(resolve(root));
  const name = docName(rootPath, doc);
  const full = onDisk(resolve(rootPath, name));
  const approved = lastApproved(full);
  if (!(approved !== undefined && fingerprint(approved) === fingerprint(text))) {
    const rec = readRecord(rootPath, name);
    if (!rec || rec.content !== fingerprint(text)) return "no review of this version: run review-doc";
    if (rec.gaps > 0) {
      if (rec.gaps === 1) return "the last review lists 1 gap: close it and run review-doc again";
      return "the last review lists " + rec.gaps + " gaps: close them and run review-doc again";
    }
  }
  const docs = chainStatus(rootPath).docs;
  for (const p of restingOn(rootPath, name, text)) {
    const path = onDisk(resolve(rootPath, p));
    if (!existsSync(path) || !statSync(path).isFile()) return "the document it rests on does not exist: " + p;
    // A registry has no approval: the owner decided each of its rows, and nobody approves the file.
    if (/^(CHECKS|CROSS-CUTTING|DECISIONS|GLOSSARY|INVARIANTS)\.md$/.test(basename(path)) || /^docs\/decisions\/\d{4}-\d{2}\.md$/.test(p)) continue;
    const entry = docs.find((x) => docName(rootPath, x.path) === p);
    const kind = entry?.kind ?? (p.startsWith("docs/") ? kindOf(p.slice("docs/".length)) : undefined);
    const body = entry ? undefined : readFileSync(path, "utf8");
    const st = entry ?? docStatus(body!, kind ?? "");
    if (st.status === "legacy") continue;
    if (kind === "REQUEST") {
      if (st.approved) continue;
      const n = basename(path).match(/^REQ-(\d+)/)?.[1] ?? "";
      return "REQ-" + n + " is " + st.status + ", not accepted: a document resting on a request needs it accepted";
    }
    if (kind === "ADR") {
      if (st.approved) continue;
      if (st.status === "Superseded" || st.status === "Rejected") return p + " is " + st.status + ": rest on another document";
      return p + " is not accepted: the owner accepts it under its Status heading first";
    }
    if (st.status === "Superseded") return p + " is superseded by " + docName(rootPath, fromDoc(path, st.by!)) + ": rest on the replacement";
    if (st.status === "missing") return p + " has no valid Status line: write Status: Draft, then approve it first";
    if (st.status === "Draft") return p + " is Draft: approve it first";
    let changed: boolean;
    if (entry) {
      changed = driftReport(rootPath, [entry]).some((x) => x.cause === "body");
    } else {
      const lines = body!.split(/\r?\n/);
      const i = headerLine(lines, "Approval");
      const token = i >= 0 ? /^Approval: content ([^;\s]+)/.exec(lines[i]!)?.[1] : undefined;
      changed = i >= 0 && (!token || !same(token, body!));
    }
    if (changed) return p + " changed since its approval: approve it again first";
  }
  const ran = await runDone(rootPath, name, text, approved);
  return ran && "refusal" in ran ? ran.refusal : undefined;
}
