import { StdioServerTransport } from "@modelcontextprotocol/server/stdio";
import { createServer } from "./server.js";

// stdout is reserved for JSON-RPC frames: log with console.error only.
const server = createServer();
await server.connect(new StdioServerTransport());
console.error("[INFO] mcp-audit-server ready on stdio");
