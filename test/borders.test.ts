import { test, expect } from "bun:test";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { borderFails } from "../scripts/borders.ts";

const ROOT = join(import.meta.dir, "..");

type Files = Record<string, string>;

function tree(files: Files): string {
  const root = mkdtempSync(join(tmpdir(), "b-"));
  for (const [rel, content] of Object.entries(files)) {
    mkdirSync(dirname(join(root, rel)), { recursive: true });
    writeFileSync(join(root, rel), content);
  }
  return root;
}

const base = (): Files => ({
  "src/a/index.ts": "export const a = 1;\n",
  "src/a/part.ts": "export const part = 'a';\n",
  "src/b/index.ts": "export const b = 1;\n",
  "src/b/part.ts": "export const part = 'b';\n",
  "src/c/index.ts": "export const c = 1;\n",
  "src/c/part.ts": "export const part = 'c';\n",
  "scripts/entry.ts": "export const entry = 1;\n",
  "scripts/format.ts": "export const format = 1;\n",
  "scripts/paths.ts": "export const paths = 1;\n",
});

const build = (over: Files = {}): string => tree({ ...base(), ...over });

// covers: ops/REQ-64/SD-5
test("a clean tree with doors and shared helpers has no failure", () => {
  const root = build({
    "src/a/index.ts": 'import { b } from "../b/index.ts";\nexport const a = b;\n',
    "src/a/part.ts": 'import { format } from "../../scripts/format.ts";\nimport { a } from "./index.ts";\nexport const part = format + a;\n',
    "scripts/entry.ts": 'import { a } from "../src/a/index.ts";\nexport const entry = a;\n',
  });
  expect(borderFails(root)).toEqual([]);
});

// covers: ops/REQ-64/SD-5
test("a skipped door with .ts fails once naming the file and the door", () => {
  const root = build({ "src/a/part.ts": 'import { part } from "../b/part.ts";\nexport const p = part;\n' });
  const f = borderFails(root);
  expect(f).toHaveLength(1);
  expect(f[0]).toContain("src/a/part.ts");
  expect(f[0]).toContain("src/b/index.ts");
});

// covers: ops/REQ-64/SD-5
test("a skipped door without the extension fails once naming the file and the door", () => {
  const root = build({ "src/a/part.ts": 'import { part } from "../b/part";\nexport const p = part;\n' });
  const f = borderFails(root);
  expect(f).toHaveLength(1);
  expect(f[0]).toContain("src/a/part.ts");
  expect(f[0]).toContain("src/b/index.ts");
});

// covers: ops/REQ-64/SD-5
test("a script importing a part of a domain fails once naming the file and the door", () => {
  const root = build({ "scripts/entry.ts": 'import { part } from "../src/a/part.ts";\nexport const entry = part;\n' });
  const f = borderFails(root);
  expect(f).toHaveLength(1);
  expect(f[0]).toContain("scripts/entry.ts");
  expect(f[0]).toContain("src/a/index.ts");
});

// covers: ops/REQ-64/SD-5
test("importing a domain folder, with or without a trailing slash, or its index file passes", () => {
  for (const spec of ["../b", "../b/", "../b/index", "../b/index.ts"]) {
    const root = build({ "src/a/part.ts": `import { b } from "${spec}";\nexport const p = b;\n` });
    expect(borderFails(root)).toEqual([]);
  }
});

// covers: ops/REQ-64/SD-5
test("a cycle between two domains fails once naming both domains", () => {
  const root = build({
    "src/a/index.ts": 'import { b } from "../b/index.ts";\nexport const a = b;\n',
    "src/b/index.ts": 'import { a } from "../a/index.ts";\nexport const b = a;\n',
  });
  const f = borderFails(root);
  expect(f).toHaveLength(1);
  expect(f[0]).toMatch(/cycle/);
  expect(f[0]).toContain("a -> b -> a");
});

// covers: ops/REQ-64/SD-5
test("a ring of three domains fails once naming all three domains", () => {
  const root = build({
    "src/a/index.ts": 'import { b } from "../b/index.ts";\nexport const a = b;\n',
    "src/b/index.ts": 'import { c } from "../c/index.ts";\nexport const b = c;\n',
    "src/c/index.ts": 'import { a } from "../a/index.ts";\nexport const c = a;\n',
  });
  const f = borderFails(root);
  expect(f).toHaveLength(1);
  expect(f[0]).toContain("a -> b -> c -> a");
});

// covers: ops/REQ-64/SD-5
test("doors importing each other's folder still make one cycle", () => {
  for (const [toA, toB] of [
    ["../a/", "../b"],
    ["../a/index", "../b"],
  ] as const) {
    const root = build({
      "src/a/index.ts": `import { b } from "${toB}";\nexport const a = b;\n`,
      "src/b/index.ts": `import { a } from "${toA}";\nexport const b = a;\n`,
    });
    const f = borderFails(root);
    expect(f).toHaveLength(1);
    expect(f[0]).toContain("a -> b -> a");
  }
});

// covers: ops/REQ-64/SD-5
test("an import from src into scripts/check.ts fails, while paths.ts passes", () => {
  const bad = tree({
    ...base(),
    "scripts/check.ts": "export const check = 1;\n",
    "src/a/part.ts": 'import { check } from "../../scripts/check.ts";\nexport const p = check;\n',
  });
  const f = borderFails(bad);
  expect(f).toHaveLength(1);
  expect(f[0]).toContain("src/a/part.ts");
  expect(f[0]).toContain("scripts/check.ts");

  const good = build({ "src/a/part.ts": 'import { paths } from "../../scripts/paths.ts";\nexport const p = paths;\n' });
  expect(borderFails(good)).toEqual([]);
});

// covers: ops/REQ-64/SD-5
test("a shared helper importing a door of src fails", () => {
  for (const helper of ["format.ts", "paths.ts"]) {
    const root = build({ [`scripts/${helper}`]: 'import { a } from "../src/a/index.ts";\nexport const h = a;\n' });
    const f = borderFails(root);
    expect(f).toHaveLength(1);
    expect(f[0]).toContain(`scripts/${helper}`);
  }
});

// covers: ops/REQ-64/SD-5
test("a .ts file directly in src fails", () => {
  const root = build({ "src/loose.ts": "export const loose = 1;\n" });
  const f = borderFails(root);
  expect(f).toHaveLength(1);
  expect(f[0]).toContain("src/loose.ts");
});

// covers: ops/REQ-64/SD-5
test("a folder inside a domain fails", () => {
  const root = build({ "src/a/nested/part.ts": "export const nested = 1;\n" });
  const f = borderFails(root);
  expect(f).toHaveLength(1);
  expect(f[0]).toContain("src/a/nested");
});

// covers: ops/REQ-64/SD-5
test("multi-line, side-effect, dynamic and re-export imports are read", () => {
  const contents = ['import {\n  part,\n} from "../b/part.ts";\nexport const p = part;\n', 'import "../b/part.ts";\nexport const p = 1;\n', 'const p = await import("../b/part.ts");\nexport { p };\n', 'export * from "../b/part.ts";\n'];
  for (const content of contents) {
    const root = build({ "src/a/part.ts": content });
    const f = borderFails(root);
    expect(f).toHaveLength(1);
    expect(f[0]).toContain("src/a/part.ts");
  }
});

// covers: ops/REQ-64/SD-5
test("imports inside a comment or a string, and type-only imports, are not read", () => {
  const root = build({
    "src/a/part.ts": ['// import { part } from "../b/part.ts";', '/* import { part } from "../b/part.ts"; */', "const s = 'import { part } from \"../b/part.ts\";';", 'import type { Part } from "../b/part.ts";', "export const p = s;"].join("\n") + "\n",
  });
  expect(borderFails(root)).toEqual([]);
});

// covers: ops/REQ-64/SD-5
test("this repository has no border break", () => {
  expect(borderFails(ROOT)).toEqual([]);
});
