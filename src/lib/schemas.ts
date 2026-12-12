import { z } from "zod";

export const FindingSchema = z.object({
  file: z.string(),
  line: z.number().int(),
  rule: z.string(),
  message: z.string(),
});

export const AuditOutputSchema = z.object({
  count: z.number().int(),
  findings: z.array(FindingSchema),
});

export const DirInputSchema = z.object({
  dir: z.string().min(1).describe("Directory to scan, relative to the allowed root"),
});
