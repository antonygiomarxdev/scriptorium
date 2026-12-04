// One list of the test files of a project (SPEC-14-1, D-56): what git lists, tracked or not ignored, that isTest accepts at any depth;
// where there is no repository, the same by a walk that skips node_modules and .git.
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join, relative } from "node:path";
import { isTest, toPosix } from "./paths.ts";
import { walk } from "./trace.ts";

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
      rel = execFileSync("git", ["ls-files", "-z", "--cached", "--others", "--exclude-standard"], { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] })
        .split("\0")
        .filter(Boolean);
    } catch {
      rel = walked([root]); // not a repository: the same rule by a walk
    }
  }
  return [...new Set(rel)]
    .filter((p) => isTest(p) && existsSync(join(root, p)))
    .map((p) => toPosix(join(root, p)))
    .sort();
}
