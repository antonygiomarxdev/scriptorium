import { expect, test } from "bun:test";
import { statSync } from "node:fs";
import { join } from "node:path";
import { typed } from "../scripts/paths.ts";
import { worktreesNamed } from "../src/shell/index.ts";
import { folder, git, put } from "./gate-project.ts";

// covers: chain/FRD-04/EX-33
test("case 1: a look-alike folder does not hide the folder named", () => {
  const parent = folder();
  const kit = join(parent, "kit");
  const K = join(parent, "\u212Ait");
  put(kit, { "a.ts": "x\n" });
  put(K, { "a.ts": "x\n" });
  const ka = statSync(kit, { bigint: true });
  const kb = statSync(K, { bigint: true });
  if (ka.dev === kb.dev && ka.ino === kb.ino) return;
  for (const root of [kit, K]) {
    git(root, "init", "-q", "-b", "main");
    git(root, "add", "a.ts");
    git(root, "commit", "-q", "-m", "init");
  }
  const O = folder();
  const out = worktreesNamed(`cat ${typed(K)}/a.ts ${typed(kit)}/a.ts`, O);
  expect(out).toContain(K);
  expect(out).toContain(kit);
});
