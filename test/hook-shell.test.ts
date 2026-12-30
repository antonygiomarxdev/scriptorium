import { expect, test } from "bun:test";
import { readFileSync, realpathSync } from "node:fs";
import { join } from "node:path";
import { gateFile } from "../scripts/gate.ts";
import { chain, put, repo, shell, specFor, tells } from "./gate-project.ts";

type Result = { code: number; out: string; err: string };

const nothing = (r: Result) => {
  expect({ code: r.code, printed: r.out + r.err }).toEqual({ code: 0, printed: "" });
};

const shown = (root: string) => realpathSync.native(root).replaceAll("\\", "/");

const refusal = (root: string, file: string) => {
  const text = gateFile(root, file);
  if (!text) throw new Error("expected a refusal for " + file);
  return text.replace(/^\[format \d+\] /, "");
};

const STOP = "Stop writing code now and leave the files as they are. Do first what each line asks: a spec or a request is shown to the owner and waits for the approval, and only the owner approves. If the owner or another session changed a file, leave it and go on.";

const refusalBlock = (folder: string, lines: string[]) => `Scriptorium: the gate refuses these changes. A shell command made them in ${folder}:\n${lines.join("\n")}\n\n${STOP}\n`;

// covers: chain/FRD-04/EX-26
// covers: chain/FRD-04/EX-29
// covers: chain/FRD-04/EX-32
test("EX-26, EX-29, EX-32: a shell command that writes an unnamed file is refused with the stop text", () => {
  for (const more of [{}, { agent_id: "x" }, { hook_event_name: "PostToolUseFailure" }]) {
    const P = repo(chain(5));
    const root = shown(P);
    const text = "export const a = 1;\n";
    const r = shell(
      P,
      () => {
        put(P, { "src/a.ts": text });
        Bun.sleepSync(1000);
      },
      more,
    );
    expect(r.code).toBe(2);
    expect(r.out).toBe("");
    expect(r.err).toBe(refusalBlock(root, [refusal(P, "src/a.ts")]));
    expect(readFileSync(join(P, "src/a.ts"), "utf8")).toBe(text);
  }
}, 120000);

// covers: chain/FRD-04/EX-35
test("EX-35: twelve refused files show the first ten and the count of the rest", () => {
  const P = repo(chain(5));
  const root = shown(P);
  const files: Record<string, string> = {};
  for (let i = 12; i >= 1; i--) files["src/f" + String(i).padStart(2, "0") + ".ts"] = "f" + i + "\n";
  const r = shell(P, () => put(P, files));
  const lines = Array.from({ length: 10 }, (_, i) => refusal(P, "src/f" + String(i + 1).padStart(2, "0") + ".ts"));
  expect(r.code).toBe(2);
  expect(r.out).toBe("");
  expect(r.err).toBe(refusalBlock(root, [...lines, "and 2 more files"]));
  expect(r.err).not.toContain("f11.ts");
  expect(r.err).not.toContain("f12.ts");
}, 120000);

// covers: chain/FRD-04/EX-27
// covers: chain/FRD-04/EX-52
test("EX-27, EX-52: a named file passes when its rows have tests, and is refused with the missing rows when they do not", () => {
  const EX4 = "| EX-4 | RULE-1 | positive | a | b | c |";
  const EX5 = "| EX-5 | RULE-1 | positive | a | b | c |";
  const P = repo(
    chain(5, {
      "docs/a/frd/FRD-01-x.md": "# X\n\nStatus: Approved (2026-12-20)\n\n" + EX4 + "\n" + EX5 + "\n",
      "test/a.test.ts": "// cov" + "ers: a/FRD-01/EX-5\n",
      "docs/a/specs/SPEC-01-1-ok.md": specFor("src/ok.ts", EX5),
      "docs/a/specs/SPEC-01-1-t.md": specFor("src/t.ts", EX4),
    }),
  );
  nothing(shell(P, () => put(P, { "src/ok.ts": "ok\n" })));
  const r = shell(P, () => put(P, { "src/t.ts": "t\n" }));
  expect(r.code).toBe(2);
  expect(r.err).toContain("src/t.ts: write the tests first: FRD-01/EX-4");
}, 120000);

// covers: chain/FRD-04/EX-28
// covers: chain/FRD-04/EX-53
test("EX-28, EX-53: exempt paths, the pin, and a git-ignored file are not refused", () => {
  const P = repo(chain(5, { ".gitignore": "dist/\n" }));
  nothing(
    shell(P, () =>
      put(P, {
        "docs/x.md": "x\n",
        "test/a.test.ts": "x\n",
        ".changeset/x.md": "x\n",
        ".scriptorium/config.json": '{"format":5} ',
        "dist/x.js": "x\n",
      }),
    ),
  );
}, 120000);

// covers: chain/FRD-04/EX-39
test("EX-39: a file changed before the command started is not reported", () => {
  const P = repo(chain(5));
  put(P, { "src/b.ts": "b\n" });
  nothing(
    shell(P, () => {
      put(P, { "docs/x.md": "x\n" });
      Bun.sleepSync(1000);
    }),
  );
}, 120000);

// covers: chain/FRD-04/EX-36
test("EX-36: a format 1 project warns with the refusal text and does not ask the agent to stop", () => {
  const P = repo(chain(1));
  const root = shown(P);
  const r = shell(P, () => put(P, { "src/a.ts": "a\n" }));
  expect(r.code).toBe(0);
  expect(r.out).toBe("");
  expect(r.err).toBe(`Scriptorium warning, nothing to do now. A shell command made these changes in ${root}:\nWARN (format 2): ${refusal(P, "src/a.ts")}\n`);
  expect(r.err).not.toContain("Stop writing code now");
}, 120000);

// covers: chain/FRD-04/EX-37
test("EX-37: a repository without docs/PRODUCT.md is not told anything", () => {
  const files = chain(5);
  delete files["docs/PRODUCT.md"];
  const P = repo(files);
  nothing(shell(P, () => put(P, { "src/a.ts": "a\n" })));
}, 120000);

// covers: chain/FRD-04/EX-58
test("EX-58: each project gets its own block from the root or from a nested folder", () => {
  const within = (prefix: string, files: Record<string, string>) => Object.fromEntries(Object.entries(files).map(([p, text]) => [prefix + "/" + p, text]));
  const P = repo({ ...within("app", chain(5)), ...within("lib", chain(5)), ...within("old", chain(1)) });
  const root = shown(P);
  const app = join(P, "app");
  const lib = join(P, "lib");
  const old = join(P, "old");
  const writeAll = () =>
    put(P, {
      "lib/src/z.ts": "z\n",
      "app/src/a.ts": "a\n",
      "app/docs/n.md": "n\n",
      "old/src/o.ts": "o\n",
      "b.ts": "b\n",
    });
  const appBlock = `Scriptorium: the gate refuses these changes. A shell command made them in ${root}/app:\n${refusal(app, "src/a.ts")}`;
  const libBlock = `Scriptorium: the gate refuses these changes. A shell command made them in ${root}/lib:\n${refusal(lib, "src/z.ts")}`;
  const warningBlock = `Scriptorium warning, nothing to do now. A shell command made these changes in ${root}/old:\nWARN (format 2): ${refusal(old, "src/o.ts")}`;
  const expected = [appBlock, libBlock, STOP, warningBlock].join("\n\n") + "\n";
  for (const cwd of [P, app]) {
    const r = shell(cwd, writeAll);
    expect(r.code).toBe(2);
    expect(r.out).toBe("");
    expect(r.err).toBe(expected);
    expect(r.err).not.toContain("b.ts");
    expect(r.err).not.toContain("docs/n.md");
    expect(r.err.split("Stop writing code now")).toHaveLength(2);
  }
}, 120000);

// covers: chain/FRD-04/EX-26
test("EX-26: other inputs: no command does nothing, and no duration reports a fresh write", () => {
  const P = repo(chain(5));
  nothing(
    shell(P, () => put(P, { "src/a.ts": "a\n" }), {
      tool_name: "Monitor",
      tool_input: { url: "https://example.com" },
    }),
  );
  const r = shell(P, () => put(P, { "src/c.ts": "c\n" }), { duration_ms: undefined });
  expect(tells(r, "src/c.ts")).toBe(true);
}, 120000);
