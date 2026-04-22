import { z } from 'zod';

export const BranchListQuerySchema = z.object({
  search: z.string().optional(),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
});

export type BranchListQuery = z.infer<typeof BranchListQuerySchema>;
