import { z } from 'zod';

export const BranchListItemSchema = z.object({
  id: z.string(),
  name: z.string(),
  organizationId: z.string(),
  country: z.string(),
  city: z.string().nullable().optional(),
});

export const BranchListResponseSchema = z.object({
  data: z.array(BranchListItemSchema),
  total: z.number(),
  page: z.number(),
  totalPages: z.number(),
});

export type BranchListResponse = z.infer<typeof BranchListResponseSchema>;
