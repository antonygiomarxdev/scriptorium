import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { toPosix } from "./paths.ts";

const SHARED = new Set(["scripts/format.ts", "scripts/paths.ts"]);

type File = { rel: string; abs: string };

function posixRelative(root: string, abs: string): string {
  return toPosix(relative(root, abs));
}

function resolveSpecifier(root: string, file: File, spec: string): string | undefined {
  const base = resolve(dirname(file.abs), spec);
  for (const candidate of [base, base + ".ts", join(base, "index.ts")]) {
    if (existsSync(candidate) && statSync(candidate).isFile()) return posixRelative(root, candidate);
  }
  return undefined;
}

function scanImports(file: File): string[] {
  const source = readFileSync(file.abs, "utf8").replace(/^#![^\n]*\n?/, "");
  return new Bun.Transpiler({ loader: "ts" })
    .scanImports(source)
    .map((i) => i.path)
    .filter((p) => p.startsWith("."));
}

function domainOf(rel: string): string | undefined {
  const m = /^src\/([^/]+)\/[^/]+$/.exec(rel);
  return m ? m[1] : undefined;
}

function cycleFails(domains: string[], edges: Map<string, Set<string>>): string[] {
  const state = new Map<string, number>();
  const stack: string[] = [];
  const fails: string[] = [];

  const visit = (domain: string): void => {
    state.set(domain, 1);
    stack.push(domain);
    for (const next of [...(edges.get(domain) ?? [])].sort()) {
      const s = state.get(next) ?? 0;
      if (s === 0) visit(next);
      else if (s === 1) {
        const cycle = stack.slice(stack.indexOf(next));
        fails.push(`src/${cycle[0]}/index.ts: dependency cycle between domains ${[...cycle, next].join(" -> ")}`);
      }
    }
    stack.pop();
    state.set(domain, 2);
  };

  for (const domain of [...domains].sort()) if ((state.get(domain) ?? 0) === 0) visit(domain);
  return fails;
}

export function borderFails(root: string): string[] {
  const rootAbs = resolve(root);
  const files: File[] = [];
  const domains: string[] = [];
  const layout: string[] = [];

  const scriptsDir = join(rootAbs, "scripts");
  if (existsSync(scriptsDir)) {
    for (const entry of readdirSync(scriptsDir, { withFileTypes: true })) {
      if (entry.isFile() && entry.name.endsWith(".ts")) {
        const abs = join(scriptsDir, entry.name);
        files.push({ rel: posixRelative(rootAbs, abs), abs });
      }
    }
  }

  const srcDir = join(rootAbs, "src");
  if (existsSync(srcDir)) {
    for (const entry of readdirSync(srcDir, { withFileTypes: true })) {
      const entryAbs = join(srcDir, entry.name);
      if (entry.isFile() && entry.name.endsWith(".ts")) {
        layout.push(`${posixRelative(rootAbs, entryAbs)}: .ts file directly in src`);
      } else if (entry.isDirectory()) {
        const domain = entry.name;
        domains.push(domain);
        for (const part of readdirSync(entryAbs, { withFileTypes: true })) {
          const partAbs = join(entryAbs, part.name);
          if (part.isFile() && part.name.endsWith(".ts")) {
            files.push({ rel: posixRelative(rootAbs, partAbs), abs: partAbs });
          } else if (part.isDirectory()) {
            layout.push(`${posixRelative(rootAbs, partAbs)}: folder inside domain ${domain}`);
          }
        }
      }
    }
  }

  const edges = new Map<string, Set<string>>(domains.map((d) => [d, new Set<string>()]));
  const fails: string[] = [...layout];

  for (const file of files) {
    const fromDomain = domainOf(file.rel);
    for (const spec of scanImports(file)) {
      const target = resolveSpecifier(rootAbs, file, spec);
      if (!target) continue;

      const targetDomain = domainOf(target);
      if (targetDomain && fromDomain !== targetDomain && target !== `src/${targetDomain}/index.ts`) {
        fails.push(`${file.rel}: skipped door of ${targetDomain}: imports ${target} instead of src/${targetDomain}/index.ts`);
      }
      if (file.rel.startsWith("src/") && target.startsWith("scripts/") && !SHARED.has(target)) {
        fails.push(`${file.rel}: upward import of ${target} from src`);
      }
      if (SHARED.has(file.rel) && target.startsWith("src/")) {
        fails.push(`${file.rel}: shared helper imports ${target} from src`);
      }
      if (fromDomain && targetDomain && fromDomain !== targetDomain) {
        edges.get(fromDomain)?.add(targetDomain);
      }
    }
  }

  fails.push(...cycleFails(domains, edges));
  return fails.sort();
}
