import { z } from 'zod';

export const DepartmentListItemSchema = z.object({
  id: z.string(),
  name: z.string(),
  branchId: z.string(),
  organizationId: z.string(),
});

export const DepartmentListResponseSchema = z.object({
  data: z.array(DepartmentListItemSchema),
  total: z.number(),
  page: z.number(),
  totalPages: z.number(),
});

export type DepartmentListResponse = z.infer<
  typeof DepartmentListResponseSchema
>;
