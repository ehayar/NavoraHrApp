import { z } from 'zod';
import { LifecycleStatusEnum } from './lifecycle.enums';

export const UpdateLifecycleSchema = z.object({
  joinDate: z.string().optional(), // updates Employment.joinDate
  status: LifecycleStatusEnum.optional(), // updates ChecklistInstance.status
});

export type UpdateLifecycle = z.infer<typeof UpdateLifecycleSchema>;
