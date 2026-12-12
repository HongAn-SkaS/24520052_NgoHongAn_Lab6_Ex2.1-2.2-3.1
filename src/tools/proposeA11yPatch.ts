import * as fs from "node:fs/promises";
import * as path from "node:path";
import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/server";
import { resolveInsideRoot } from "../lib/paths.js";
import { fixClickableDivs, unifiedDiff } from "../lib/a11y.js";
import { failure } from "../lib/result.js";

const InputSchema = z.object({
  file: z.string().min(1).describe("A .tsx/.jsx/.html file, relative to the allowed root"),
  apply: z.boolean().default(false).describe("false = return the diff only; true = write the file"),
});
const OutputSchema = z.object({ changed: z.boolean(), applied: z.boolean(), diff: z.string() });

export function registerProposeA11yPatch(server: McpServer): void {
  server.registerTool(
    "propose_a11y_patch",
    {
      title: "Propose a11y patch",
      description:
        "MUTATING when apply=true. Converts clickable <div>/<span> into <button type=\"button\"> and returns a unified diff. Requires human approval.",
      inputSchema: InputSchema,
      outputSchema: OutputSchema,
      annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: true },
    },
    async ({ file, apply }) => {
      console.error(`[INFO] propose_a11y_patch: ${file} apply=${apply}`);
      try {
        const full = resolveInsideRoot(file);
        if (![".tsx", ".jsx", ".html"].includes(path.extname(full))) {
          return failure(new Error("Only .tsx, .jsx and .html files are supported"));
        }
        const before = await fs.readFile(full, "utf8");
        const after = fixClickableDivs(before);
        const diff = unifiedDiff(file, before, after);
        const changed = before !== after;
        if (apply && changed) await fs.writeFile(full, after, "utf8");
        const structuredContent = { changed, applied: apply && changed, diff };
        return { content: [{ type: "text" as const, text: diff || "No changes needed." }], structuredContent };
      } catch (err) {
        return failure(err);
      }
    },
  );
}
