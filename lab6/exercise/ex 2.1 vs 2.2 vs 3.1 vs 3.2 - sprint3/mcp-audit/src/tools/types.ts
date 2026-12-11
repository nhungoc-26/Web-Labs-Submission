import { z } from 'zod/v4';

export const FindingSchema = z.object({
  rule: z.string(),
  severity: z.enum(['critical', 'high', 'serious', 'moderate', 'minor']),
  file: z.string(),
  line: z.number().int(),
  message: z.string(),
  wcag: z.string().optional(),
});
export type Finding = z.infer<typeof FindingSchema>;

export const AuditOutputSchema = z.object({
  ok: z.boolean(),
  scannedFiles: z.number().int(),
  findings: z.array(FindingSchema),
  error: z.string().optional(),
});
export type AuditOutput = z.infer<typeof AuditOutputSchema>;
