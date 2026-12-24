import { test, expect } from "bun:test";
import { join } from "node:path";
import { readFormat, reviewModel } from "../scripts/format.ts";

const root = join(import.meta.dir, "..");

// covers: chain/TP-18/B-7
test("the project pins reviewModel claude-sonnet-5-6 at format 5 or newer", () => {
  expect(reviewModel(root)).toBe("claude-sonnet-5-6");
  expect(readFormat(root)).toBeGreaterThanOrEqual(5);
});
