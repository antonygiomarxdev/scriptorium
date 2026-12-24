import { readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { readAnswer, withCopy, writeQuestion, type Reader } from "./reader.ts";
import { readRecord, writeRecord } from "./record.ts";

export type Facts = {
  root: string;
  doc: string;
  files: string[];
  restsOn: string[];
  approved?: string;
  done?: string;
  model: string;
  date: string;
  home: string[];
  fingerprint: (text: string) => string;
};

const NO = "the reader gave no result: run review-doc again";

export async function reviewDoc(facts: Facts, reader: Reader): Promise<{ code: 0 | 1; lines: string[] }> {
  return await withCopy(facts.root, facts.files, async (copy) => {
    const path = join(copy, facts.doc);
    let inCopy = false;
    try {
      inCopy = statSync(path).isFile();
    } catch {
      inCopy = false;
    }
    if (!inCopy) return { code: 1, lines: [`${facts.doc} is not in the copy: git ignores it`] };
    // Fingerprint the copy, not the project: the project may be edited while the reader works.
    const content = facts.fingerprint(readFileSync(path, "utf8"));
    writeQuestion(copy, { doc: facts.doc, restsOn: facts.restsOn, approved: facts.approved, done: facts.done });
    const answer = await reader(copy, facts.model);
    const no = (detail: string) => ({ code: 1 as const, lines: detail ? [NO, detail] : [NO] });
    if ("error" in answer) return no(answer.error);
    const parsed = readAnswer(answer.text);
    if (!parsed) return no(answer.text);
    const inARow = parsed.gaps === 0 ? 0 : (readRecord(facts.root, facts.doc)?.inARow ?? 0) + 1;
    writeRecord(facts.root, facts.doc, { content, gaps: parsed.gaps, answer: parsed.answer, model: facts.model, date: facts.date, done: facts.done, inARow }, facts.home);
    const lines = [parsed.answer];
    if (inARow >= 3) lines.push(`${inARow} reviews in a row list a gap: tell the owner that the document is probably too large or a decision is missing`);
    return { code: parsed.gaps === 0 ? 0 : 1, lines };
  });
}

export { claudeReader, type Reader } from "./reader.ts";
export { readRecord, type ReviewRecord } from "./record.ts";
