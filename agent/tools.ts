import { createMCPClient } from "@ai-sdk/mcp";
import { StdioMCPTransport } from "@ai-sdk/mcp/mcp-stdio";
import type { ToolSet } from "ai";

type McpClient = Awaited<ReturnType<typeof createMCPClient>>;

/** Least privilege: the agent may only call these tools (names verified against the servers). */
export const PLAYWRIGHT_ALLOWLIST = [
  "browser_navigate",
  "browser_snapshot",
  "browser_console_messages",
  "browser_network_requests",
] as const;

export const DEVTOOLS_ALLOWLIST = [
  "new_page",
  "navigate_page",
  "take_snapshot",
  "list_console_messages",
  "list_network_requests",
  "lighthouse_audit",
  "performance_start_trace",
  "performance_stop_trace",
  "performance_analyze_insight",
] as const;

function cleanEnv(extra: Record<string, string> = {}): Record<string, string> {
  const env: Record<string, string> = {};
  for (const [k, v] of Object.entries(process.env)) if (v !== undefined) env[k] = v;
  return { ...env, ...extra };
}

export function pick(tools: ToolSet, allow: readonly string[]): ToolSet {
  return Object.fromEntries(Object.entries(tools).filter(([name]) => allow.includes(name)));
}

export type Connections = { tools: ToolSet; close: () => Promise<void> };

export async function connectAll(projectRoot: string): Promise<Connections> {
  const audit = await createMCPClient({
    transport: new StdioMCPTransport({
      command: "npx",
      args: ["tsx", "src/index.ts"],
      env: cleanEnv({ MCP_ALLOWED_ROOT: projectRoot }),
    }),
  });
  // Versions are pinned on purpose (supply-chain safety). Bump deliberately.
  const playwright = await createMCPClient({
    transport: new StdioMCPTransport({ command: "npx", args: ["-y", "@playwright/mcp@0.0.87", "--headless"], env: cleanEnv() }),
  });
  const devtools = await createMCPClient({
    transport: new StdioMCPTransport({
      command: "npx",
      args: ["-y", "chrome-devtools-mcp@1.16.0", "--headless", "--no-performance-crux"],
      env: cleanEnv(),
    }),
  });

  const clients: McpClient[] = [audit, playwright, devtools];
  const tools: ToolSet = {
    ...(await audit.tools()),
    ...pick(await playwright.tools(), PLAYWRIGHT_ALLOWLIST),
    ...pick(await devtools.tools(), DEVTOOLS_ALLOWLIST),
  };
  return { tools, close: async () => void (await Promise.all(clients.map((c) => c.close()))) };
}
