import { test, expect } from "bun:test";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { formatWait, highestFormat } from "../scripts/format-wait.ts";

// SPEC-16-1: a git repository in a temporary folder. `released` are the formats tagged in scripts/ at the release v0.1.0 (none: no tag);
// `added` are formats of a new script committed after it; `pin` goes to .scriptorium/config.json.
// Tags are built here so this file's own source holds no "[format N]" literal.
const tag = (n: number) => "[" + "format " + n + "]";
function repo(released: number[] | undefined, added: number[], pin: number) {
  const dir = mkdtempSync(join(tmpdir(), "format-wait-"));
  const g = (...a: string[]) => execFileSync("git", a, { cwd: dir, encoding: "utf8" });
  g("init", "-q");
  g("config", "user.email", "t@example.com");
  g("config", "user.name", "T");
  g("config", "commit.gpgsign", "false");
  g("config", "tag.gpgsign", "false"); // a global tag.gpgsign would make `git tag` ask for a message
  mkdirSync(join(dir, "scripts"), { recursive: true });
  mkdirSync(join(dir, ".scriptorium"), { recursive: true });
  writeFileSync(join(dir, ".scriptorium", "config.json"), JSON.stringify({ format: pin }));
  const script = (name: string, formats: number[]) => writeFileSync(join(dir, "scripts", name), formats.map((n) => "export const r" + n + ' = "' + tag(n) + ' a rule";').join("\n") + "\n");
  script("old.ts", released ?? []);
  g("add", "-A");
  g("commit", "-q", "-m", "release");
  if (released) g("tag", "v0.1.0");
  script("new.ts", added);
  g("add", "-A");
  g("commit", "-q", "-m", "change");
  return dir;
}

// covers: chain/FRD-16/EX-1
test("EX-1: release and change both reach format 6, pin 2: passes, no new format", () => {
  const r = formatWait(repo([2, 6], [6], 2));
  expect(r.code).toBe(0);
  expect(r.lines).toEqual(["formats: highest 6, last release 6, pin 2"]);
});

// covers: chain/FRD-16/EX-2
test("EX-2: the change adds format 7 over a release at 6, pin 2: fails with the migrate line", () => {
  const dir = repo([2, 6], [7], 2);
  const r = formatWait(dir);
  expect(r.code).toBe(1);
  expect(r.lines).toEqual(["a rule of format 7 needs this repository pinned at 6 or above; the pin is 2: migrate first or hold the rule back"]);
  const cli = spawnSync("bun", [join(import.meta.dir, "..", "scripts", "format-wait.ts"), dir], { encoding: "utf8" });
  expect(cli.status).toBe(1);
  expect(cli.stderr).toContain("a rule of format 7 needs this repository pinned at 6 or above; the pin is 2");
});

// covers: chain/FRD-16/EX-3
test("EX-3: the same with pin 6 passes", () => {
  const r = formatWait(repo([2, 6], [7], 6));
  expect(r.code).toBe(0);
  expect(r.lines).toEqual(["formats: highest 7, last release 6, pin 6"]);
});

// covers: chain/FRD-16/EX-4
test("EX-4: the same with pin 5 fails naming format 7, pin 5 and format 6", () => {
  const r = formatWait(repo([2, 6], [7], 5));
  expect(r.code).toBe(1);
  expect(r.lines.length).toBe(1);
  expect(r.lines[0]).toContain("format 7");
  expect(r.lines[0]).toContain("pinned at 6");
  expect(r.lines[0]).toContain("the pin is 5");
});

// covers: chain/FRD-16/EX-5
test("EX-5: with no release tag and rules of format 6 it passes and prints no earlier release", () => {
  const dir = repo(undefined, [6], 2);
  const r = formatWait(dir);
  expect(r.code).toBe(0);
  expect(r.lines).toEqual(["no earlier release"]);
  const cli = spawnSync("bun", [join(import.meta.dir, "..", "scripts", "format-wait.ts"), dir], { encoding: "utf8" });
  expect(cli.status).toBe(0);
  expect(cli.stdout).toContain("no earlier release");
});

// covers: chain/FRD-16/EX-6
test("EX-6: checks tagged as formats 2, 3, 4 and 6 give 6; no tag gives 0", () => {
  expect(highestFormat([tag(2) + " a", "x " + tag(3) + " b " + tag(6), tag(4)])).toBe(6);
  expect(highestFormat(["no tag here", ""])).toBe(0);
});

// covers: chain/FRD-16/EX-9
test("EX-9: a tag that is not a release (wip) after the release tag is ignored", () => {
  const dir = repo([2, 6], [7], 2);
  execFileSync("git", ["tag", "wip"], { cwd: dir });
  const r = formatWait(dir);
  expect(r.code).toBe(1);
  expect(r.lines[0]).toContain("a rule of format 7 needs this repository pinned at 6 or above; the pin is 2");
});

// covers: chain/FRD-16/EX-10
test("EX-10: only tags named v<digits> are release tags when several other tags sit on the change", () => {
  const dir = repo([2, 6], [7], 2);
  execFileSync("git", ["tag", "wip"], { cwd: dir });
  execFileSync("git", ["tag", "snapshot"], { cwd: dir });
  const r = formatWait(dir);
  expect(r.code).toBe(1);
  expect(r.lines[0]).toContain("needs this repository pinned at 6 or above");
});
