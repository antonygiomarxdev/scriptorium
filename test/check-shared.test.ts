import { test, expect } from "bun:test";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, realpathSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import * as check from "../scripts/check.ts";
import { MAP } from "../scripts/mutation.ts";

// covers: chain/TP-18/B-6
test("case 1: doneCommand reads the one command under Done when", () => {
  expect(check.doneCommand("## Done when\n`a b`\n\n## Next\n`c`\n")).toBe("a b");
  expect(check.doneCommand("## Done when\r\n`a b`\r\n\r\n## Next\r\n`c`\r\n")).toBe("a b");
  expect(check.doneCommand("## Done when\n`a`\n`b`\n")).toBeUndefined();
  expect(check.doneCommand("## Done when\nx\n")).toBeUndefined();
  expect(check.doneCommand("## Next\n`a`\n")).toBeUndefined();
  expect(check.doneCommand("## Done when\n```\na\n```\n")).toBeUndefined();
});

// covers: chain/TP-18/B-6
test("case 2: sameNumber finds the FRD or TP with the number of a spec", () => {
  const root = mkdtempSync(join(realpathSync.native(tmpdir()), "check-shared-"));
  try {
    mkdirSync(join(root, "a/frd"), { recursive: true });
    writeFileSync(join(root, "a/frd/FRD-01-y.md"), "");
    writeFileSync(join(root, "a/frd/FRD-020-z.md"), "");
    const spec = (name: string) => join(root, "a/specs", name);
    expect(check.sameNumber(spec("SPEC-01-x.md"), "frd")).toBe(join(root, "a/frd/FRD-01-y.md"));
    expect(check.sameNumber(spec("SPEC-01-2-x.md"), "frd")).toBe(join(root, "a/frd/FRD-01-y.md"));
    expect(check.sameNumber(spec("SPEC-01-x.md"), "tp")).toBeUndefined();
    mkdirSync(join(root, "a/tp"), { recursive: true });
    writeFileSync(join(root, "a/tp/TP-01-y.md"), "");
    expect(check.sameNumber(spec("SPEC-01-x.md"), "tp")).toBe(join(root, "a/tp/TP-01-y.md"));
    expect(check.sameNumber(spec("SPEC-02-x.md"), "frd")).toBeUndefined();
    expect(check.sameNumber(spec("SPEC-020-x.md"), "frd")).toBeUndefined();
    expect(check.sameNumber(spec("x.md"), "frd")).toBeUndefined();
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

// covers: chain/TP-18/B-6
test("case 3: MAP holds the test files of each script", () => {
  // what each list had before, and the entry it gains; later specs add more
  const lists: Record<string, string[]> = {
    "scripts/drift.ts": ["test/drift.test.ts", "test/gate.test.ts", "test/last-approved.test.ts"],
    "scripts/history.ts": ["test/history.test.ts", "test/last-approved.test.ts"],
    "scripts/testfiles.ts": ["test/testfiles.test.ts", "test/last-approved.test.ts"],
    "scripts/pre-commit.ts": ["test/hooks.test.ts", "test/install.test.ts", "test/review-record.test.ts"],
    "scripts/check.ts": ["test/check.test.ts", "test/cli.test.ts", "test/format.test.ts", "test/frozen-formats.test.ts", "test/hooks.test.ts", "test/check-shared.test.ts"],
  };
  for (const [script, tests] of Object.entries(lists)) expect(MAP[script]).toEqual(expect.arrayContaining(tests));
});
