import { mkdirSync, mkdtempSync, realpathSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

// A new empty folder in the real temporary folder, in no repository.
export function folder(): string {
  return mkdtempSync(join(realpathSync.native(tmpdir()), "scriptorium-gate-"));
}

// Writes each file under root, with its folders.
export function put(root: string, files: Record<string, string>): void {
  for (const [p, text] of Object.entries(files)) {
    const at = join(root, p);
    mkdirSync(dirname(at), { recursive: true });
    writeFileSync(at, text);
  }
}

const APPROVED = "# X\n\nStatus: Approved (2026-12-20)\n";

// The files of a project at the given format, then extra.
export function chain(format: number, extra?: Record<string, string>): Record<string, string> {
  return {
    "docs/PRODUCT.md": APPROVED,
    "docs/a/PRD.md": APPROVED,
    "docs/a/frd/FRD-01-x.md": APPROVED + "\n| EX-4 | RULE-1 | positive | a | b | c |\n",
    ".scriptorium/config.json": JSON.stringify({ format }),
    ...extra,
  };
}

// An approved spec whose Files table names file and whose Rows section holds rows.
export function specFor(file: string, rows = ""): string {
  return `# SPEC-01-1: X

Status: Approved (2026-12-20)
Rests on: ../frd/FRD-01-x.md

## Rows

${rows}

## Files

| Path | Create or change | Holds |
|---|---|---|
| ${file} | Change | x |
`;
}

// Git's stdout; throws with its stderr when it fails.
export function git(cwd: string, ...args: string[]): string {
  const r = Bun.spawnSync(["git", "-c", "user.name=t", "-c", "user.email=t@example.com", "-c", "commit.gpgsign=false", "-c", "core.autocrlf=false", ...args], { cwd });
  if (r.exitCode !== 0) throw new Error(r.stderr.toString());
  return r.stdout.toString();
}

// A new repository on branch main with these files in one commit.
export function repo(files: Record<string, string>): string {
  const root = folder();
  put(root, files);
  git(root, "init", "-q", "-b", "main");
  git(root, "add", "-A");
  git(root, "commit", "-q", "-m", "init");
  return root;
}

// Runs a hook script of this repository: a string goes to stdin as it is, anything else as JSON.
export function hook(script: string, input: unknown, o: { cwd?: string; args?: string[]; tmp?: string; project?: string } = {}): { code: number; out: string; err: string } {
  const text = typeof input === "string" ? input : JSON.stringify(input);
  const env: Record<string, string | undefined> = { ...process.env, ...(o.tmp ? { TEMP: o.tmp, TMP: o.tmp, TMPDIR: o.tmp } : {}) };
  if (o.project === undefined) delete env.CLAUDE_PROJECT_DIR;
  else env.CLAUDE_PROJECT_DIR = o.project;
  const r = Bun.spawnSync([process.execPath, join(import.meta.dir, "..", "scripts", script), ...(o.args ?? [])], {
    cwd: o.cwd ?? realpathSync.native(tmpdir()),
    stdin: Buffer.from(text),
    env,
  });
  return { code: r.exitCode ?? 1, out: r.stdout.toString(), err: r.stderr.toString() };
}

// Runs f after a wait long enough to separate its writes from earlier ones, then feeds the shell hook how long f took.
export function shell(cwd: string, f: () => void, more: Record<string, unknown> = {}, tmp?: string, project?: string): { code: number; out: string; err: string } {
  Bun.sleepSync(1700);
  const start = Date.now();
  f();
  const duration_ms = Date.now() - start;
  return hook(
    "hook-shell.ts",
    {
      session_id: "s",
      cwd,
      tool_name: "Bash",
      tool_input: { command: "x" },
      duration_ms,
      ...more,
    },
    { tmp, project },
  );
}

// Whether the result tells the agent that no approved spec names the file in its Files table.
export function tells(r: { code: number; err: string }, file: string): boolean {
  return r.code === 2 && r.err.includes(file + ": no approved spec names it in its Files table");
}
