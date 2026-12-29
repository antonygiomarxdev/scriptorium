import { afterAll, expect, test } from "bun:test";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { basename, join, relative, resolve } from "node:path";
import { samePath, typed } from "../scripts/paths.ts";
import { worktreesNamed } from "../src/shell/index.ts";

const tmpRoot = realpathSync.native(tmpdir());
const tmpHasSpace = tmpRoot.includes(" ");

function makeRepo(dir: string): string {
  mkdirSync(dir, { recursive: true });
  execFileSync("git", ["init", "-q"], { cwd: dir, stdio: "ignore" });
  return dir;
}

function newRepo(prefix: string): string {
  return makeRepo(mkdtempSync(join(tmpRoot, prefix)));
}

const A = newRepo("shell-look-a-");
const B = newRepo("shell-look-b-");
const parentS = mkdtempSync(join(tmpRoot, "shell-look-s-"));
const S = makeRepo(join(parentS, "my repo"));
const parentT = mkdtempSync(join(tmpRoot, "shell-look-t-"));
const T = makeRepo(join(parentT, "Tom's repo"));
const H = realpathSync.native(mkdtempSync(join(homedir(), "shell-look-h-")));
makeRepo(H);
const outside = mkdtempSync(join(tmpRoot, "shell-look-outside-"));

mkdirSync(join(A, "src"), { recursive: true });
mkdirSync(join(A, "lib"), { recursive: true });
mkdirSync(join(A, "nested"), { recursive: true });
writeFileSync(join(A, "nested", ".git"), "any text\n");
mkdirSync(join(A, "empty", ".git"), { recursive: true });
mkdirSync(join(B, "src"), { recursive: true });
symlinkSync(join(B, "src"), join(A, "link"), "junction");

afterAll(() => rmSync(H, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }));

const a = typed(A);
const b = typed(B);
const s = typed(S);

const asNamed = (command: string, cwd: string): string[] => worktreesNamed(command, cwd).map(samePath);

function expectNamed(command: string, cwd: string, expected: string[]): void {
  expect(asNamed(command, cwd), command).toEqual(expected.map(samePath));
}

// covers: chain/TP-04/B-2
test("case 1: every way of writing a path to B finds B", () => {
  expect(existsSync(join(B, "src"))).toBe(true);
  expect(existsSync(join(B, "src", "new.ts"))).toBe(false);
  const commands = [`cat > "${join(B, "src", "a.ts")}"`, `python -c "open('${b}/src/a.ts','w').write('x')"`];
  if (!tmpHasSpace) {
    commands.push(`echo x > ${b}/src/new.ts`, `node g.js --out=${b}/a.ts`, `Set-Content ${B}/a.ts,${B}/b.ts -Value x`, `(cd ${typed(relative(A, B))} && ls)`, `echo first\necho x > ${b}/a.ts`);
  }
  for (const command of commands) expectNamed(command, A, [A, B]);
});

// covers: chain/TP-04/B-2
test("case 2: S with a space and T with an apostrophe are found", () => {
  const commands = [`echo x > '${s}/a.ts'`];
  if (!tmpHasSpace) {
    commands.push(`echo x > ${typed(parentS)}/my\\ repo/a.ts`, `echo x > ${typed(parentS)}/"my repo/a.ts"`, `# don't\necho x > ${typed(parentS)}/"my repo/a.ts"\n# it's done`);
  }
  for (const command of commands) expectNamed(command, A, [A, S]);
  if (!tmpHasSpace) expectNamed(`echo x > ${typed(parentT)}/"Tom's repo/a.ts"`, A, [A, T]);
});

// covers: chain/TP-04/B-2
test("case 3: a repository H in the home folder is found through ~", () => {
  const name = basename(H);
  const home = samePath(realpathSync.native(homedir()));
  const dropHome = (got: string[]) => (existsSync(join(homedir(), ".git")) ? got.filter((p) => samePath(p) !== home) : got);
  expect(dropHome(asNamed(`echo x > ~/${name}/a.ts`, A))).toEqual([A, H].map(samePath));
  expect(dropHome(asNamed(`echo x > ~/"${name}/a.ts"`, A))).toEqual([A, H].map(samePath));
});

// covers: chain/TP-04/B-2
test("case 4: /tmp under a disk without tmp, and a drive letter in lower case", () => {
  if (!existsSync(resolve(A, "/tmp"))) {
    const fromTemp = typed(relative(tmpRoot, B));
    expectNamed(`echo x > /tmp/${fromTemp}/a.ts`, A, [A, B]);
  }
  const drive = /^([A-Za-z]):\/(.*)$/.exec(b);
  if (drive) expectNamed(`echo x > /${drive[1]!.toLowerCase()}/${drive[2]}/a.ts`, A, [A, B]);
});

// covers: chain/TP-04/B-2
test("case 5: commands that name only A or an overlong word stay at A", () => {
  expectNamed("ls", A, [A]);
  expectNamed("ls lib && echo a.ts nothing/at/all", A, [A]);
  const longWord = `${b}/${"x".repeat(1001 - b.length - 1)}`;
  expect(longWord.length).toBe(1001);
  expectNamed(`ls ${longWord}`, A, [A]);
  const otherA = A.replace(/[A-Za-z]/g, (c) => (c === c.toLowerCase() ? c.toUpperCase() : c.toLowerCase()));
  if (existsSync(otherA)) expectNamed(`ls ${typed(otherA)}`, A, [A]);
});

// covers: chain/TP-04/B-2
test("case 6: cwd inside A, a missing folder under A, and a folder in no repository", () => {
  expectNamed("ls", join(A, "lib"), [A]);
  expectNamed("ls", join(A, "lib", "gone"), [A]);
  expectNamed("ls", outside, []);
  if (!tmpHasSpace) expectNamed(`ls ${b}`, outside, [B]);
});

// covers: chain/TP-04/B-2
test("case 7: a nested worktree with a .git file counts, an empty .git folder does not", () => {
  const nested = join(A, "nested");
  expectNamed("ls nested", A, [A, nested]);
  expectNamed("ls nested/x.ts", A, [A, nested]);
  expectNamed("ls empty", A, [A]);
  if (!tmpHasSpace) expectNamed(`ls ${a}/nested`, outside, [nested]);
  writeFileSync(join(A, "lib", "file.ts"), "x\n");
  if (!tmpHasSpace) expectNamed(`ls ${a}/lib/file.ts/x`, outside, []);
});

// covers: chain/TP-04/B-2
test("case 8: relative paths and links lead to B, or to A and B", () => {
  expectNamed(`rm ${typed(relative(A, B))}/src/*.ts`, A, [A, B]);
  expectNamed("echo x > link/a.ts", A, [A, B]);
  expectNamed("rm link", A, [A, B]);
  if (!tmpHasSpace) {
    const fromOutside = asNamed(`rm ${typed(join(A, "link"))}`, outside);
    expect(fromOutside.slice().sort()).toEqual([A, B].map(samePath).sort());
  }
  expectNamed("ls", join(A, "link"), [B]);
});

// covers: chain/TP-04/B-2
test("case 9: comment-like words, device names and the localhost share", () => {
  const start = performance.now();
  expectNamed("echo '//components/Button //nohost/share/a.ts' > x.ts", A, [A]);
  expectNamed("curl --url=//nohost/share", A, [A]);
  expect(performance.now() - start).toBeLessThan(1000);
  expectNamed("echo x > /dev/stderr; echo y > src/NUL; echo z > src/CON", A, [A]);
  const drive = /^([A-Za-z]):\//.exec(a);
  if (!tmpHasSpace && drive) {
    const shareRoot = `//localhost/${drive[1]}$/`;
    if (existsSync(shareRoot)) {
      const restA = a.slice(3);
      const restB = b.slice(3);
      const shareA = `${shareRoot}${restA}`;
      const shareB = `${shareRoot}${restB}`;
      const got = asNamed(`echo x > ${shareB}/a.ts`, shareA);
      expect(got).toHaveLength(2);
    }
  }
});

// covers: chain/TP-04/B-2
test("case 10: a 150,000-character command and a 5,000-line heredoc take less than 5 seconds", () => {
  const line = "const a = 'b'; foo(\"c d\", 1);";
  const heredoc = ["cat <<'EOF'", ...Array.from({ length: 5000 }, () => line), "EOF"].join("\n");
  expect(heredoc.length).toBeGreaterThanOrEqual(150000);
  const startHeredoc = performance.now();
  expectNamed(heredoc, A, [A]);
  expect(performance.now() - startHeredoc).toBeLessThan(5000);
});
