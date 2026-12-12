import type { ModelMessage } from "ai";

/** Minimal structural type so this works with any ToolLoopAgent instance. */
type Generates = {
  generate: (args: { messages: ModelMessage[] }) => Promise<{
    text: string;
    content: ReadonlyArray<{ type: string; approvalId?: string; toolCall?: { toolName: string; input: unknown } }>;
    response: { messages: ModelMessage[] };
  }>;
};

export type ApprovalRequest = { approvalId: string; toolName: string; input: unknown };
export type Approver = (request: ApprovalRequest) => Promise<boolean>;

/** Hard cap on human-approval rounds, on top of the per-run stopWhen bound. */
const MAX_APPROVAL_ROUNDS = 5;

/** Human-in-the-loop driver: pauses on tool-approval-request and resumes with the human's answer. */
export async function runWithApproval(agent: Generates, prompt: string, approve: Approver): Promise<string> {
  const messages: ModelMessage[] = [{ role: "user", content: prompt }];

  for (let round = 0; round < MAX_APPROVAL_ROUNDS; round++) {
    const result = await agent.generate({ messages });
    messages.push(...result.response.messages);

    const requests = result.content.flatMap((part) =>
      part.type === "tool-approval-request" && part.approvalId && part.toolCall
        ? [{ approvalId: part.approvalId, toolName: part.toolCall.toolName, input: part.toolCall.input }]
        : [],
    );
    if (requests.length === 0) return result.text;

    const responses = [];
    for (const request of requests) {
      const approved = await approve(request);
      responses.push({ type: "tool-approval-response" as const, approvalId: request.approvalId, approved });
    }
    messages.push({ role: "tool", content: responses });
  }
  return "Stopped: too many approval rounds.";
}
