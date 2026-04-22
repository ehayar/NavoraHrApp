import { z } from 'zod';
import { LifecycleTaskStatusEnum } from './lifecycle.enums';

export const UpdateLifecycleTaskSchema = z.object({
  status: LifecycleTaskStatusEnum.optional(),
  dueDate: z.string().nullable().optional(),
  assignedToUserId: z.string().optional(),
});

export type UpdateLifecycleTask = z.infer<typeof UpdateLifecycleTaskSchema>;
