import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";

// covers: ops/REQ-64/SD-3
test("the typecheck includes src, scripts and test", () => {
  const tsconfig = JSON.parse(readFileSync("tsconfig.json", "utf8"));
  expect(tsconfig.include).toContain("src");
  expect(tsconfig.include).toContain("scripts");
  expect(tsconfig.include).toContain("test");
});

// covers: ops/REQ-64/SD-3
test("the package files include src and scripts", () => {
  const pkg = JSON.parse(readFileSync("package.json", "utf8"));
  expect(pkg.files).toContain("src");
  expect(pkg.files).toContain("scripts");
});
