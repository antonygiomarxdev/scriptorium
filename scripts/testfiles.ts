// One list of the test files of a project (SPEC-14-1, D-56): what git lists, tracked or not ignored, that isTest accepts at any depth;
// where there is no repository, the same by a walk that skips node_modules and .git.
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { isTest, toPosix } from "./paths.ts";
import { walk } from "./trace.ts";

function gitFiles(root: string, ...flags: string[]): string[] {
  return execFileSync("git", ["ls-files", "-z", ...flags], { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], maxBuffer: 2 ** 30 })
    .split("\0")
    .filter(Boolean);
}

const hasGit = (root: string): boolean => {
  let d = resolve(root);
  for (;;) {
    if (existsSync(join(d, ".git"))) return true;
    const p = dirname(d);
    if (p === d) return false;
    d = p;
  }
};

// SPEC-18-2: every file of a project, from git when it is a repository and by a walk that includes node_modules and large files otherwise.
export function projectFiles(root: string): string[] {
  if (hasGit(root)) {
    const names = [...gitFiles(root, "--cached", "--recurse-submodules"), ...gitFiles(root, "--others", "--exclude-standard")].filter((p) => !p.endsWith("/"));
    return [...new Set(names)].map(toPosix).sort();
  }
  const out: string[] = [];
  const scan = (dir: string, prefix: string) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      if (e.name === ".git" || e.isSymbolicLink()) continue;
      const p = join(dir, e.name),
        rel = prefix ? prefix + "/" + e.name : e.name;
      if (e.isDirectory()) {
        if (existsSync(join(p, ".git"))) out.push(...projectFiles(p).map((x) => rel + "/" + x));
        else scan(p, rel);
      } else if (e.isFile()) out.push(toPosix(rel));
    }
  };
  scan(resolve(root), "");
  return [...new Set(out)].sort();
}

// wide = false: only the files under the root test/ and tests/ (the narrow list, for a project that has none of its own layout).
export function testFiles(root: string, wide = true): string[] {
  const walked = (dirs: string[]) => {
    const out: string[] = [];
    for (const d of dirs) if (existsSync(d)) walk(d, out);
    return out.map((p) => toPosix(relative(root, p)));
  };
  let rel: string[];
  if (!wide) rel = walked([join(root, "test"), join(root, "tests")]);
  else {
    try {
      rel = gitFiles(root, "--cached", "--others", "--exclude-standard");
    } catch {
      rel = walked([root]); // not a repository: the same rule by a walk
    }
  }
  return [...new Set(rel)]
    .filter((p) => isTest(p) && existsSync(join(root, p)))
    .map((p) => toPosix(join(root, p)))
    .sort();
}
