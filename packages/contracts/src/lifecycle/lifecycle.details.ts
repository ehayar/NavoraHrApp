import { z } from 'zod';
import { LifecycleStatusEnum, LifecycleTypeEnum } from './lifecycle.enums';
import { LifecycleTaskSchema } from './lifecycle.task';

export const LifecycleDetailsSchema = z.object({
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
    employmentStatus: z.string().nullable().optional(),
  }),

  totalTasks: z.number().int().min(0),
  completedTasks: z.number().int().min(0),
  completionPercentage: z.number().min(0).max(100),

  canEdit: z.boolean(),
  canDelete: z.boolean(),

  tasks: z.array(LifecycleTaskSchema),
});

export type LifecycleDetails = z.infer<typeof LifecycleDetailsSchema>;
