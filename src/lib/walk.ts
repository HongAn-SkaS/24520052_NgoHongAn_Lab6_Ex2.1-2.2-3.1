import * as fs from "node:fs/promises";
import * as path from "node:path";

const IGNORED_DIRS = new Set(["node_modules", ".git", "dist", "build", "coverage", ".next"]);
const MAX_FILE_BYTES = 1_000_000;

/** Recursively list files, skipping heavy/irrelevant directories and huge files. */
export async function walk(dir: string): Promise<string[]> {
  const out: string[] = [];
  const entries = await fs.readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!IGNORED_DIRS.has(entry.name)) out.push(...(await walk(full)));
    } else if (entry.isFile()) {
      const { size } = await fs.stat(full);
      if (size <= MAX_FILE_BYTES) out.push(full);
    }
  }
  return out;
}
