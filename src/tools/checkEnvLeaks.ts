import type { McpServer } from "@modelcontextprotocol/server";
import { resolveInsideRoot } from "../lib/paths.js";
import { scanForSecrets } from "../lib/secrets.js";
import { auditResult, failure } from "../lib/result.js";
import { AuditOutputSchema, DirInputSchema } from "../lib/schemas.js";

export function registerCheckEnvLeaks(server: McpServer): void {
  server.registerTool(
    "check_env_leaks",
    {
      title: "Check env leaks",
      description:
        "Scans a project directory for hardcoded secrets, un-gitignored .env files and dead Heroku URLs. Read-only.",
      inputSchema: DirInputSchema,
      outputSchema: AuditOutputSchema,
      annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true },
    },
    async ({ dir }) => {
      console.error(`[INFO] check_env_leaks: ${dir}`);
      try {
        const findings = await scanForSecrets(resolveInsideRoot(dir));
        return auditResult(findings, "Clean: zero leaked credentials detected.");
      } catch (err) {
        return failure(err);
      }
    },
  );
}
