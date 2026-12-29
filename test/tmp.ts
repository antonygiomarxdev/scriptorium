// Every folder a test makes goes inside one folder of this run, deleted at the end: 832 were left behind in each run before (R-137).
import { afterAll } from "bun:test";
import { mkdtempSync, realpathSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const run = mkdtempSync(join(realpathSync.native(tmpdir()), "scriptorium-tests-"));
for (const name of ["TEMP", "TMP", "TMPDIR"]) process.env[name] = run;
afterAll(() => rmSync(run, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }));
