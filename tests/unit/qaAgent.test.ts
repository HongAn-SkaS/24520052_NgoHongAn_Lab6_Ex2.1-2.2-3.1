import { describe, it, expect, vi } from "vitest";
import { tool } from "ai";
import { MockLanguageModelV4 } from "ai/test";
import { z } from "zod";
import { createQaAgent, MAX_STEPS } from "../../agent/qaAgent.js";
import { runWithApproval } from "../../agent/approval.js";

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

describe("approval gate", () => {
  it("does NOT execute the mutating tool without human approval", async () => {
    const model = loopingModel("propose_a11y_patch", { file: "Card.tsx", apply: true });
    const execute = vi.fn(async () => "patched");
    const agent = createQaAgent(model, {
      propose_a11y_patch: tool({
        description: "patch",
        inputSchema: z.object({ file: z.string(), apply: z.boolean() }),
        execute,
      }),
    });

    const result = await agent.generate({ prompt: "fix the buttons" });

    expect(execute).not.toHaveBeenCalled();
    expect(result.content.map((c) => c.type)).toContain("tool-approval-request");
  });
});

describe("human-in-the-loop driver", () => {
  function modelThatPatchesOnce() {
    let n = 0;
    return new MockLanguageModelV4({
      doGenerate: async () =>
        ++n === 1
          ? {
              content: [
                {
                  type: "tool-call" as const,
                  toolCallId: "c1",
                  toolName: "propose_a11y_patch",
                  input: JSON.stringify({ file: "Card.tsx", apply: true }),
                },
              ],
              finishReason: { unified: "tool-calls" as const, raw: undefined },
              usage,
              warnings: [],
            }
          : {
              content: [{ type: "text" as const, text: "done" }],
              finishReason: { unified: "stop" as const, raw: undefined },
              usage,
              warnings: [],
            },
    });
  }
  const patchTool = (execute: () => Promise<string>) => ({
    propose_a11y_patch: tool({
      description: "patch",
      inputSchema: z.object({ file: z.string(), apply: z.boolean() }),
      execute,
    }),
  });

  it("runs the mutating tool only after the human approves", async () => {
    const execute = vi.fn(async () => "patched");
    const agent = createQaAgent(modelThatPatchesOnce(), patchTool(execute));
    const asked: string[] = [];
    const out = await runWithApproval(agent, "fix it", async (r) => {
      asked.push(r.toolName);
      return true;
    });
    expect(asked).toEqual(["propose_a11y_patch"]);
    expect(execute).toHaveBeenCalledTimes(1);
    expect(out).toBe("done");
  });

  it("never runs the mutating tool when the human denies", async () => {
    const execute = vi.fn(async () => "patched");
    const agent = createQaAgent(modelThatPatchesOnce(), patchTool(execute));
    await runWithApproval(agent, "fix it", async () => false);
    expect(execute).not.toHaveBeenCalled();
  });
});
