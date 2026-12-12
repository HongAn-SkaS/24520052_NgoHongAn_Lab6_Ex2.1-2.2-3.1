import * as path from "node:path";

/** Root that tools may read. Override with MCP_ALLOWED_ROOT. */
export function allowedRoot(): string {
  return path.resolve(process.env.MCP_ALLOWED_ROOT ?? process.cwd());
}

/** Resolve `dir` and refuse anything outside the allowed root (path traversal guard). */
export function resolveInsideRoot(dir: string, root: string = allowedRoot()): string {
  const resolved = path.resolve(root, dir);
  const rel = path.relative(root, resolved);
  if (rel.startsWith("..") || path.isAbsolute(rel)) {
    throw new Error(`Path is outside the allowed root: ${dir}`);
  }
  return resolved;
}
