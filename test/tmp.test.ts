import { afterAll, expect, test } from "bun:test";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const root = mkdtempSync(join(tmpdir(), "tmp-test-"));
const repo = join(import.meta.dir, "..");

afterAll(() => rmSync(root, { recursive: true, force: true }));

function run(shouldFail: boolean) {
  const name = shouldFail ? "fail" : "pass";
  const empty = mkdtempSync(join(root, `empty-${name}-`));
  const marker = join(root, `marker-${name}`);
  const file = join(root, `child-${name}.test.ts`);
  writeFileSync(
    file,
    `import { test } from "bun:test";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

test("leaves a folder behind", () => {
  const made = mkdtempSync(join(tmpdir(), "left-behind-"));
  writeFileSync(${JSON.stringify(marker)}, made);
  if (${shouldFail}) throw new Error("failed as asked");
});
`,
  );
  const result = Bun.spawnSync([process.execPath, "test", file], {
    cwd: repo,
    env: { ...process.env, TEMP: empty, TMP: empty, TMPDIR: empty },
    stdout: "pipe",
    stderr: "pipe",
  });
  const output = `child stdout:\n${result.stdout.toString()}\nchild stderr:\n${result.stderr.toString()}`;
  const leftBehind = existsSync(marker) ? readFileSync(marker, "utf8") : undefined;
  expect({ exitCode: result.exitCode === 0 ? 0 : "non-zero", leftBehind: Boolean(leftBehind), empty: readdirSync(empty) }, output).toEqual({
    exitCode: shouldFail ? "non-zero" : 0,
    leftBehind: true,
    empty: [],
  });
  expect(existsSync(leftBehind!), `child left ${leftBehind} behind\n${output}`).toBe(false);
}

test("a passing run leaves no folder in tmp", () => {
  run(false);
});

test("a failing run leaves no folder in tmp", () => {
  run(true);
});
