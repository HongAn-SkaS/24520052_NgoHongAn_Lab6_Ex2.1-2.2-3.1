import { ToolLoopAgent, isStepCount, type LanguageModel, type ToolSet } from "ai";

/** Hard ceiling on loop iterations (rubric: stopWhen: isStepCount(15)). */
export const MAX_STEPS = 15;
/** Tools that change files. They must never run without a human. */
export const MUTATING_TOOLS = ["propose_a11y_patch"] as const;

export const QA_INSTRUCTIONS = [
  "You are a web QA agent. Audit the project for leaked secrets and WCAG 2.2 AA problems.",
  "Use check_env_leaks and audit_wcag_buttons first, then browser tools to verify the live page.",
  "Never apply a patch without explicit human approval. Prefer propose_a11y_patch with apply=false.",
  "Never print full secret values. Report file, line and rule only.",
].join(" ");

export function createQaAgent(model: LanguageModel, tools: ToolSet) {
  return new ToolLoopAgent({
    model,
    instructions: QA_INSTRUCTIONS,
    tools,
    stopWhen: isStepCount(MAX_STEPS),
    toolApproval: { propose_a11y_patch: "user-approval" },
  });
}
