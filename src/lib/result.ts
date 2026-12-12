import type { Finding } from "./types.js";

export type AuditOutput = { count: number; findings: Finding[] };

/** Audit result: findings => isError:true so hosts/LLMs treat it as a failed check. */
export function auditResult(findings: Finding[], okMessage: string) {
  const structuredContent: AuditOutput = { count: findings.length, findings };
  const text =
    findings.length === 0
      ? okMessage
      : findings.map((f) => `${f.file}:${f.line} [${f.rule}] ${f.message}`).join("\n");
  return {
    isError: findings.length > 0,
    content: [{ type: "text" as const, text }],
    structuredContent,
  };
}

/** Expected runtime failure (bad path, unreadable dir). Never throw: let the LLM self-correct. */
export function failure(err: unknown) {
  const message = err instanceof Error ? err.message : String(err);
  return { isError: true, content: [{ type: "text" as const, text: `Tool failed: ${message}` }] };
}
