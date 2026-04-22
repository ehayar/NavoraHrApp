import { z } from 'zod';

export const GetChecklistTodosQuerySchema = z.object({
  search: z.string().optional(),
  status: z.enum(['PENDING', 'COMPLETED', 'OVERDUE', 'IN_PROGRESS']).optional(),
  type: z.enum(['ONBOARDING', 'OFFBOARDING']).optional(),
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(10),
});

export type GetChecklistTodosQueryDto = z.infer<
  typeof GetChecklistTodosQuerySchema
>;
