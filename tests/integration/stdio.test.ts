import { describe, it, expect, afterEach } from "vitest";
import { makeProject, FAKE_API_KEY } from "../unit/helpers.js";
import { startServer, type StdioClient } from "./stdioClient.js";

let client: StdioClient | undefined;
afterEach(() => client?.kill());

describe("mcp-audit-server over stdio", () => {
  it("lists the read-only audit tools with output schemas", async () => {
    client = await startServer(process.cwd());
    const res = await client.request(2, "tools/list");
    const tools = res.result.tools as { name: string; annotations: { readOnlyHint: boolean }; outputSchema: unknown }[];
    const names = tools.map((t) => t.name);
    expect(names).toEqual(expect.arrayContaining(["check_env_leaks", "audit_wcag_buttons"]));
    for (const name of ["check_env_leaks", "audit_wcag_buttons"]) {
      const tool = tools.find((t) => t.name === name);
      expect(tool?.outputSchema).toBeTruthy();
      expect(tool?.annotations.readOnlyHint).toBe(true);
    }
  });

  it("detects a planted secret with isError:true and structuredContent", async () => {
    const root = await makeProject({ "src/c.ts": `export const apiKey = "${FAKE_API_KEY}";\n` });
    client = await startServer(root);
    const res = await client.request(3, "tools/call", { name: "check_env_leaks", arguments: { dir: "." } });
    expect(res.result.isError).toBe(true);
    expect(res.result.structuredContent.count).toBe(1);
    expect(JSON.stringify(res.result)).not.toContain(FAKE_API_KEY);
  });

  it("detects a planted clickable div with audit_wcag_buttons", async () => {
    const root = await makeProject({ "Card.tsx": `export const A = () => <div onClick={go}>Like</div>;\n` });
    client = await startServer(root);
    const res = await client.request(4, "tools/call", { name: "audit_wcag_buttons", arguments: { dir: "." } });
    expect(res.result.isError).toBe(true);
    expect(res.result.structuredContent.findings[0].rule).toBe("clickable-non-button");
  });

  it("returns isError:true (not a crash) for a path outside the root", async () => {
    const root = await makeProject({});
    client = await startServer(root);
    const res = await client.request(5, "tools/call", { name: "check_env_leaks", arguments: { dir: "../.." } });
    expect(res.result.isError).toBe(true);
    expect(res.result.content[0].text).toMatch(/outside the allowed root/);
  });

  it("keeps stdout 100% valid JSON-RPC (logs go to stderr)", async () => {
    const root = await makeProject({});
    client = await startServer(root);
    await client.request(6, "tools/call", { name: "check_env_leaks", arguments: { dir: "." } });
    for (const line of client.stdoutLines) expect(() => JSON.parse(line)).not.toThrow();
  });
});
