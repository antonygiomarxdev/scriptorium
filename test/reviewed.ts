// Writes the review record of the text doc, relative to root, holds now, with the given gaps (SPEC-18-17).
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { fingerprint } from "../scripts/drift.ts";
import { writeRecord } from "../src/review/record.ts";

export function reviewed(root: string, doc: string, gaps = 0): void {
  const content = fingerprint(readFileSync(join(root, doc), "utf8"));
  writeRecord(root, doc, { content, gaps, answer: "RESULT: OK", model: "m", date: "2026-12-20", inARow: 0 }, []);
}
