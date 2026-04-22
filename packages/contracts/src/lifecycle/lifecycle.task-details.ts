import { z } from 'zod';
import { LifecycleTypeEnum } from './lifecycle.enums';

export const TaskStatusEnum = z.enum(['PENDING', 'COMPLETED', 'OVERDUE']);

export const LifecycleTaskDetailsSchema = z.object({
  id: z.string(),
  lifecycleId: z.string(),
  checklistType: LifecycleTypeEnum,
  task: z.object({
    id: z.string().nullable().optional(),
    name: z.string(),
    description: z.string().nullable(),
    mandatory: z.boolean(),
    typeLabel: z.string(),
  }),
  assignee: z.object({
    id: z.string(),
    name: z.string(),
    email: z.string(),
    picture: z.string().nullable(),
  }),
  dueDate: z.string().nullable(),
  status: TaskStatusEnum,
  completedAt: z.string().nullable(),

  permissions: z.object({
    readOnly: z.boolean(),
    canComplete: z.boolean(),
    canEdit: z.boolean(),
    canDelete: z.boolean(),
  }),
});

export type LifecycleTaskDetails = z.infer<typeof LifecycleTaskDetailsSchema>;
