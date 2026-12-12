import { createInterface } from "node:readline/promises";
import { anthropic } from "@ai-sdk/anthropic";
import { connectAll } from "./tools.js";
import { createQaAgent } from "./qaAgent.js";
import { runWithApproval } from "./approval.js";

const out = (s: string) => process.stdout.write(`${s}\n`);

async function main(): Promise<void> {
  const target = process.argv[2] ?? ".";
  const pageUrl = process.argv[3]; // optional: live page to verify with Playwright / DevTools MCP
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const { tools, close } = await connectAll(process.cwd());

  try {
    const agent = createQaAgent(anthropic(process.env.QA_MODEL ?? "claude-sonnet-5-5"), tools);
    const prompt =
      `Audit the directory "${target}" for secrets and WCAG button problems.` +
      (pageUrl ? ` Then verify ${pageUrl} with browser_snapshot and report console errors.` : "") +
      " Propose (do not apply) fixes.";

    const answer = await runWithApproval(agent, prompt, async ({ toolName, input }) => {
      const reply = await rl.question(`\nAPPROVE ${toolName} ${JSON.stringify(input)} ? [y/N] `);
      return reply.trim().toLowerCase() === "y";
    });
    out(`\n${answer}`);
  } finally {
    rl.close();
    await close();
  }
}

main().catch((err: unknown) => {
  process.stderr.write(`${err instanceof Error ? err.stack : String(err)}\n`);
  process.exitCode = 1;
});
