import { describe, it, expect, vi } from "vitest";
import { tool } from "ai";
import { MockLanguageModelV4 } from "ai/test";
import { z } from "zod";
import { createQaAgent, MAX_STEPS } from "../../agent/qaAgent.js";

const usage = {
  inputTokens: { total: 1, noCache: 1, cacheRead: 0, cacheWrite: 0 },
  outputTokens: { total: 1, text: 1, reasoning: 0 },
};

/** A model that never stops: it requests `toolName` on every single turn. */
function loopingModel(toolName: string, input: object) {
  let n = 0;
  return new MockLanguageModelV4({
    doGenerate: async () => ({
      content: [
        { type: "tool-call" as const, toolCallId: `call-${++n}`, toolName, input: JSON.stringify(input) },
      ],
      finishReason: { unified: "tool-calls" as const, raw: undefined },
      usage,
      warnings: [],
    }),
  });
}

describe("qaAgent safety bounds", () => {
  it("stops a runaway loop at exactly MAX_STEPS (15) model calls", async () => {
    const model = loopingModel("check_env_leaks", { dir: "." });
    const execute = vi.fn(async () => "clean");
    const agent = createQaAgent(model, {
      check_env_leaks: tool({ description: "scan", inputSchema: z.object({ dir: z.string() }), execute }),
    });

    const result = await agent.generate({ prompt: "audit everything forever" });

    expect(MAX_STEPS).toBe(15);
    expect(result.steps).toHaveLength(15);
    expect(model.doGenerateCalls).toHaveLength(15);
    expect(execute).toHaveBeenCalledTimes(15);
  });
});
