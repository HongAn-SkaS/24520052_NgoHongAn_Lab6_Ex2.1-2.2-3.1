import { McpServer } from "@modelcontextprotocol/server";

export function createServer(): McpServer {
  return new McpServer({ name: "mcp-audit-server", version: "2.0.0" });
}
