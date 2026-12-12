import { describe, it, expect, afterEach } from "vitest";
import * as fs from "node:fs/promises";
import * as path from "node:path";
import { makeProject } from "../unit/helpers.js";
import { startServer, type StdioClient } from "./stdioClient.js";

let client: StdioClient | undefined;
afterEach(() => client?.kill());

describe("propose_a11y_patch (mutating tool)", () => {
  it("is advertised as NOT read-only", async () => {
    client = await startServer(process.cwd());
    const res = await client.request(2, "tools/list");
    const tool = (res.result.tools as { name: string; annotations: { readOnlyHint: boolean } }[]).find(
      (t) => t.name === "propose_a11y_patch",
    );
    expect(tool?.annotations.readOnlyHint).toBe(false);
  });

  it("only writes the file when apply=true", async () => {
    const root = await makeProject({ "Card.tsx": `<div onClick={go}>Like</div>` });
    client = await startServer(root);

    const dry = await client.request(3, "tools/call", {
      name: "propose_a11y_patch",
      arguments: { file: "Card.tsx", apply: false },
    });
    expect(dry.result.structuredContent).toMatchObject({ changed: true, applied: false });
    expect(await fs.readFile(path.join(root, "Card.tsx"), "utf8")).toContain("<div");

    const real = await client.request(4, "tools/call", {
      name: "propose_a11y_patch",
      arguments: { file: "Card.tsx", apply: true },
    });
    expect(real.result.structuredContent).toMatchObject({ changed: true, applied: true });
    expect(await fs.readFile(path.join(root, "Card.tsx"), "utf8")).toContain('<button type="button"');
  });

  it("rejects unsupported file types and path escapes without crashing", async () => {
    const root = await makeProject({ "notes.txt": "x" });
    client = await startServer(root);
    const bad = await client.request(5, "tools/call", { name: "propose_a11y_patch", arguments: { file: "notes.txt" } });
    expect(bad.result.isError).toBe(true);
    const esc = await client.request(6, "tools/call", { name: "propose_a11y_patch", arguments: { file: "../../etc/passwd" } });
    expect(esc.result.isError).toBe(true);
  });
});
