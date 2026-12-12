import { describe, it, expect } from "vitest";
import * as path from "node:path";
import { resolveInsideRoot } from "../../src/lib/paths.js";

describe("resolveInsideRoot", () => {
  it("accepts paths inside the root", () => {
    const root = path.resolve("/work");

    expect(resolveInsideRoot("src", root)).toBe(
      path.resolve(root, "src"),
    );
  });

  it("rejects traversal and absolute escapes", () => {
    const root = path.resolve("/work");

    expect(() =>
      resolveInsideRoot("../etc", root),
    ).toThrow(/outside/);

    expect(() =>
      resolveInsideRoot(path.resolve("/etc/passwd"), root),
    ).toThrow(/outside/);
  });
});