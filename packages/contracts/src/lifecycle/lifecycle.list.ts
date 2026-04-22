import { z } from 'zod';
import { LifecycleStatusEnum, LifecycleTypeEnum } from './lifecycle.enums';

export const LifecycleListItemSchema = z.object({
  id: z.string(),
  type: LifecycleTypeEnum,
  status: LifecycleStatusEnum,

  templateName: z.string(),

  startedAt: z.string(),
  completedAt: z.string().nullable(),

  user: z.object({
    id: z.string(),
    name: z.string(),
    picture: z.string().nullable(),
    joinDate: z.string(),
  }),

  totalTasks: z.number().int().min(0),
  completedTasks: z.number().int().min(0),
  completionPercentage: z.number().min(0).max(100),

  canEdit: z.boolean(),
  canDelete: z.boolean(),
});

export type LifecycleListItem = z.infer<typeof LifecycleListItemSchema>;

export const LifecycleListResponseSchema = z.object({
  data: z.array(LifecycleListItemSchema),
  total: z.number().int().min(0),
  page: z.number().int().min(1),
  totalPages: z.number().int().min(0),
});

export type LifecycleListResponse = z.infer<typeof LifecycleListResponseSchema>;
