import { z } from 'zod';

export const registerSchema = z.object({ name: z.string().trim().min(2).max(80), email: z.string().trim().email().max(120), password: z.string().min(8).max(128) });
export const loginSchema = z.object({ email: z.string().email(), password: z.string().min(1) });
export const passwordSchema = z.object({ currentPassword: z.string().min(1), newPassword: z.string().min(8).max(128) });
export const jobSchema = z.object({
  name: z.string().trim().min(2).max(120),
  datasetA: z.object({ filename: z.string().max(200), headers: z.array(z.string()).min(1).max(50), rows: z.array(z.record(z.any())).max(5000), warnings: z.array(z.string()).optional().default([]), invalidRows: z.number().optional().default(0) }),
  datasetB: z.object({ filename: z.string().max(200), headers: z.array(z.string()).min(1).max(50), rows: z.array(z.record(z.any())).max(5000), warnings: z.array(z.string()).optional().default([]), invalidRows: z.number().optional().default(0) }),
  mapping: z.record(z.string()).optional().default({}),
  uniqueField: z.string().min(1),
  compareFields: z.array(z.string()).max(50).optional().default([]),
  options: z.object({ trim: z.boolean().optional(), caseInsensitive: z.boolean().optional(), numericFields: z.array(z.string()).optional(), exact: z.boolean().optional() }).optional().default({}),
});
export const runSchema = z.object({
  datasetA: jobSchema.shape.datasetA.optional(),
  datasetB: jobSchema.shape.datasetB.optional(),
  mapping: z.record(z.string()).optional(),
  uniqueField: z.string().optional(),
  compareFields: z.array(z.string()).optional(),
  options: z.object({ trim: z.boolean().optional(), caseInsensitive: z.boolean().optional(), numericFields: z.array(z.string()).optional(), exact: z.boolean().optional() }).optional(),
});
export const discrepancyPatchSchema = z.object({
  status: z.enum(['open', 'in_review', 'resolved', 'ignored']).optional(),
  notes: z.string().max(2000).optional(),
  resolutionReason: z.string().max(500).optional(),
});

export function parse(schema, data) {
  const result = schema.safeParse(data || {});
  if (!result.success) {
    const err = new Error('Validation failed'); err.status = 400;
    err.details = result.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message }));
    throw err;
  }
  return result.data;
}
