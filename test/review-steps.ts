import { readFileSync } from "node:fs";
import { join } from "node:path";

export const STEPS = [
  'check.ts" review-doc <document>',
  "close in the document each one marked MUST",
  "in the documents it rests on, in the code or in another source",
  "ask the owner, one question at a time, each with your recommendation",
  "Run `review-doc` again, until it exits 0",
  "stop and tell the owner what it says",
  "which model reviews the documents, and recommend `claude-sonnet-5-6`",
  'as `"reviewModel": "<model>"` and keep the other keys',
  "Short path: .scriptorium/config.json",
  "commit its review record with it",
];
export const GREEN_KINDS = ["Stays green: <reason>", "a refactor;", "an operations spec;", "a spec whose work existed before its first recorded approval;", "a spec whose work is done and that quotes a row no test tags"];
export const INSTALL_STEPS = ['cli.ts" install', "Right after `install`, and before `docs/PRODUCT.md` exists", "because a short name opens an older model", '{ "format": <newest>, "reviewModel": "<model>" }'];

export const skill = (name: string): string => readFileSync(join(import.meta.dir, "..", "skills", name, "SKILL.md"), "utf8").replaceAll("\r\n", "\n");

// Names each step not found after the one before it, as `missing` in test/text.test.ts does, with literal texts.
export function missing(name: string, text: string, steps: string[]): string[] {
  const out: string[] = [];
  let from = 0;
  for (const step of steps) {
    const at = text.indexOf(step, from);
    if (at === -1) out.push(name + ": " + step);
    else from = at + step.length;
  }
  return out;
}

export function block(text: string): string {
  const start = text.indexOf("**Review before the owner is asked.**");
  const at = text.indexOf("\nWhen you commit the document,");
  if (start === -1 || at === -1) return "";
  const end = text.indexOf("\n", at + 1);
  return text.slice(start, end === -1 ? text.length : end);
}
