import type { McpServer } from "@modelcontextprotocol/server";
import { resolveInsideRoot } from "../lib/paths.js";
import { auditDirectory } from "../lib/a11y.js";
import { auditResult, failure } from "../lib/result.js";
import { AuditOutputSchema, DirInputSchema } from "../lib/schemas.js";

export function registerAuditWcagButtons(server: McpServer): void {
  server.registerTool(
    "audit_wcag_buttons",
    {
      title: "Audit WCAG buttons",
      description:
        "Scans .tsx/.jsx/.html for clickable <div>/<span> that should be <button>, and buttons without an accessible name. Read-only.",
      inputSchema: DirInputSchema,
      outputSchema: AuditOutputSchema,
      annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true },
    },
    async ({ dir }) => {
      console.error(`[INFO] audit_wcag_buttons: ${dir}`);
      try {
        const findings = await auditDirectory(resolveInsideRoot(dir));
        return auditResult(findings, "Clean: all interactive elements are semantic and labelled.");
      } catch (err) {
        return failure(err);
      }
    },
  );
}
