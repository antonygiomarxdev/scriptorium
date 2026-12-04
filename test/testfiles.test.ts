import { test, expect } from "bun:test";
import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { scanTags } from "../scripts/trace.ts";
import { testFiles } from "../scripts/testfiles.ts";

// A folder with the given files; `git` makes it a repository that tracks `tracked` and ignores what .gitignore names.
function project(files: string[], o: { git?: boolean; tracked?: string[]; ignore?: string } = {}) {
  const root = mkdtempSync(join(tmpdir(), "testfiles-"));
  for (const f of files) {
    mkdirSync(dirname(join(root, f)), { recursive: true });
    writeFileSync(join(root, f), "// covers: chain/FRD-01/EX-1\n");
  }
  if (o.ignore) writeFileSync(join(root, ".gitignore"), o.ignore);
  if (o.git) {
    execFileSync("git", ["init", "-q"], { cwd: root });
    if (o.tracked?.length) execFileSync("git", ["add", ...o.tracked], { cwd: root });
  }
  return root;
}
const listed = (root: string, wide = true) => testFiles(root, wide).map((p) => p.replaceAll("\\", "/").replace(root.replaceAll("\\", "/") + "/", ""));

// covers: chain/FRD-14/EX-1
test("EX-1: tracked test files at any depth are listed, sorted, and a source file is not", () => {
  const tracked = ["apps/x/test/a.test.ts", "packages/y/src/b.spec.ts", "test/c.test.ts", "src/app.ts"];
  const root = project(tracked, { git: true, tracked });
  expect(listed(root)).toEqual(["apps/x/test/a.test.ts", "packages/y/src/b.spec.ts", "test/c.test.ts"]);
  expect(testFiles(root).every((p) => !p.includes("\\"))).toBe(true); // forward slashes only
});

// covers: chain/FRD-14/EX-1
test("EX-1: the list can be handed to the tag scan, which reads a file as well as a folder", () => {
  const tracked = ["apps/x/test/a.test.ts", "test/c.test.ts"];
  const root = project(tracked, { git: true, tracked });
  const tags = scanTags(...tracked.map((f) => join(root, f))); // files, as the list gives them
  expect(tags.length).toBe(2);
  expect(tags.every((t) => t.frd === "FRD-01" && t.id === "EX-1")).toBe(true);
});

// covers: chain/FRD-14/EX-2
test("EX-2: a test file that .gitignore leaves out is not listed", () => {
  const root = project(["test/a.test.ts", "node_modules/p/test/d.test.ts"], { git: true, tracked: ["test/a.test.ts"], ignore: "node_modules/\n" });
  expect(listed(root)).toEqual(["test/a.test.ts"]);
});

// covers: chain/FRD-14/EX-3
test("EX-3: a test file just created, neither added nor ignored, is listed", () => {
  const root = project(["test/e.test.ts"], { git: true });
  expect(listed(root)).toEqual(["test/e.test.ts"]);
});

// covers: chain/FRD-14/EX-4
test("EX-4: with no git repository the list is by a walk that skips node_modules", () => {
  const root = project(["test/a.test.ts", "node_modules/p/x.test.ts"]);
  expect(listed(root)).toEqual(["test/a.test.ts"]);
});

// covers: chain/FRD-14/EX-1
test("EX-1: narrow gives only the root test and tests folders, wide also a nested test folder", () => {
  const files = ["test/a.test.ts", "tests/b.test.ts", "apps/x/test/c.test.ts", "packages/y/src/d.spec.ts"];
  const root = project(files, { git: true, tracked: files });
  expect(listed(root, false)).toEqual(["test/a.test.ts", "tests/b.test.ts"]);
  expect(listed(root, true)).toEqual(["apps/x/test/c.test.ts", "packages/y/src/d.spec.ts", "test/a.test.ts", "tests/b.test.ts"]);
});
