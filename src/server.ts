import { McpServer } from "@modelcontextprotocol/server";
import { registerCheckEnvLeaks } from "./tools/checkEnvLeaks.js";
import { registerAuditWcagButtons } from "./tools/auditWcagButtons.js";

export function createServer(): McpServer {
  const server = new McpServer({ name: "mcp-audit-server", version: "2.0.0" });
  registerCheckEnvLeaks(server);
  registerAuditWcagButtons(server);
  return server;
}
