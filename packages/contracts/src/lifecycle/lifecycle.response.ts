import { z } from 'zod';
import { dateSchema } from '../common/date.schema';

export const LifecycleListItemSchema = z.object({
  id: z.string(),
  user: z.object({
    name: z.string(),
    picture: z.string().nullable(),
    joinDate: dateSchema,
  }),
  completionPercentage: z.number(),
  canEdit: z.boolean(),
  canDelete: z.boolean(),
});

export const GetLifecycleResponseSchema = z.object({
  data: z.array(LifecycleListItemSchema),
  total: z.number(),
  page: z.number(),
  totalPages: z.number(),
});

export type GetLifecycleResponse = z.infer<typeof GetLifecycleResponseSchema>;
