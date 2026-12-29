import { afterAll, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chainState } from "../scripts/gate.ts";
import { commitRefusals, gated, RELEASE_BUMP_FILES } from "../scripts/pre-commit.ts";

const P = mkdtempSync(join(tmpdir(), "scriptorium-commit-refusals-"));
afterAll(() => rmSync(P, { recursive: true, force: true }));

const APPROVED = "# X\nStatus: Approved (2026-12-20)\n";
const specDoc = (files: string[]) => APPROVED + "Rests on: ../frd/FRD-01-x.md\n\n## Files\n| Path | Create or change | Holds |\n|---|---|---|\n" + files.map((f) => "| `" + f + "` | Create | x |").join("\n") + "\n";

const P_FILES: Record<string, string> = {
  "docs/PRODUCT.md": APPROVED,
  "docs/a/PRD.md": APPROVED,
  "docs/a/frd/FRD-01-x.md": APPROVED,
  ".scriptorium/config.json": '{"format":5}',
  "docs/a/specs/SPEC-01-1-x.md": specDoc(["src/ok.ts"]),
};
for (const [p, text] of Object.entries(P_FILES)) {
  mkdirSync(join(P, p, ".."), { recursive: true });
  writeFileSync(join(P, p), text);
}

const NO = (f: string) => "[format 2] " + f + ": no approved spec names it in its Files table";

// covers: chain/TP-04/B-3
test("only gated files no approved spec names are refused, in order", () => {
  const files = ["src/b.ts", "src/ok.ts", "docs/x.md", ".changeset/x.md", "test/a.test.ts", ".scriptorium/config.json", "src/a.ts"];
  const rows = files.map((f) => "A\t" + f);
  const r = commitRefusals(P, rows, files);
  expect(r).toHaveLength(2);
  expect(r[0]!.startsWith(NO("src/b.ts"))).toBe(true);
  expect(r[1]!.startsWith(NO("src/a.ts"))).toBe(true);
});

// covers: chain/TP-04/B-3
test("a release bump exempts the release files, and a non-bump refuses them all", () => {
  const rows = ["M\tpackage.json", "M\tCHANGELOG.md", "M\t.claude-plugin/plugin.json", "D\t.changeset/x.md"];
  const bumpFiles = ["package.json", "CHANGELOG.md", ".claude-plugin/plugin.json"];
  expect(commitRefusals(P, rows, bumpFiles)).toEqual([]);
  expect(commitRefusals(P, rows, ["package.json"])).toEqual([]);
  const files = [...bumpFiles, "src/b.ts"];
  const r = commitRefusals(P, [...rows, "M\tsrc/b.ts"], files);
  expect(r).toHaveLength(4);
  files.forEach((f, i) => expect(r[i]!.startsWith(NO(f))).toBe(true));
});

// covers: chain/TP-04/B-3
test("a package.json bump with no changeset deleted is refused", () => {
  const r = commitRefusals(P, ["M\tpackage.json"], ["package.json"]);
  expect(r).toHaveLength(1);
  expect(r[0]!.startsWith(NO("package.json"))).toBe(true);
});

// covers: chain/TP-04/B-3
test("a given state is used without reading the chain again", () => {
  const rows = ["A\tsrc/b.ts"];
  const before = commitRefusals(P, rows, ["src/b.ts"]);
  const state = chainState(P);
  expect(commitRefusals(P, rows, ["src/b.ts"], state)).toEqual(before);
  expect(before).toHaveLength(1);
  expect(before[0]!.startsWith(NO("src/b.ts"))).toBe(true);
  const spec2 = join(P, "docs/a/specs/SPEC-01-2-x.md");
  writeFileSync(spec2, specDoc(["src/b.ts"]));
  try {
    const withState = commitRefusals(P, rows, ["src/b.ts"], state);
    expect(withState).toHaveLength(1);
    expect(withState[0]!.startsWith(NO("src/b.ts"))).toBe(true);
    expect(commitRefusals(P, rows, ["src/b.ts"])).toEqual([]);
  } finally {
    rmSync(spec2, { force: true });
  }
});

// covers: chain/TP-04/B-3
test("the chain is read only when a file needs it", () => {
  const prd = join(P, "docs/a/PRD.md");
  const text = readFileSync(prd, "utf8");
  rmSync(prd);
  mkdirSync(prd);
  try {
    expect(() => chainState(P)).toThrow();
    expect(commitRefusals(P, [], ["docs/x.md", ".scriptorium/config.json"])).toEqual([]);
  } finally {
    rmSync(prd, { recursive: true, force: true });
    writeFileSync(prd, text);
  }
});

// covers: chain/TP-04/B-3
test("gated tells docs, changesets and tests from judged paths", () => {
  for (const p of ["src/a.ts", "package.json", "app/docs/x.md"]) expect(gated(p)).toBe(true);
  for (const p of ["docs/x.md", ".changeset/x.md", ".scriptorium/config.json", "test/a.ts", "src/a.test.ts"]) expect(gated(p)).toBe(false);
});

// covers: chain/TP-04/B-3
test("RELEASE_BUMP_FILES holds the version files", () => {
  expect([...RELEASE_BUMP_FILES].sort()).toEqual([".claude-plugin/plugin.json", "CHANGELOG.md", "package.json"]);
});
