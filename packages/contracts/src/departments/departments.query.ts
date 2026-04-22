import { z } from 'zod';

export const DepartmentListQuerySchema = z.object({
  branchId: z.string().uuid().optional(),
  search: z.string().optional(),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(50),
});

export type DepartmentListQuery = z.infer<typeof DepartmentListQuerySchema>;
