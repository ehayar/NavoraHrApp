import { z } from 'zod';
import { LifecycleTaskStatusEnum } from './lifecycle.enums';

export const LifecycleTaskSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string().nullable(),
  mandatory: z.boolean(),

  dueDate: z.string().nullable(),
  status: LifecycleTaskStatusEnum,

  assignee: z.object({
    id: z.string(),
    name: z.string(),
    picture: z.string().nullable(),
  }),

  readOnly: z.boolean(),
  canComplete: z.boolean(),
  canEdit: z.boolean(),
  canDelete: z.boolean(),
});

export type LifecycleTask = z.infer<typeof LifecycleTaskSchema>;
