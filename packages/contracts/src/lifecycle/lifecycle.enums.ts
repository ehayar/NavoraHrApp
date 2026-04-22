import { z } from 'zod';

export const LifecycleTypeEnum = z.enum(['ONBOARDING', 'OFFBOARDING']);
export const LifecycleStatusEnum = z.enum([
  'IN_PROGRESS',
  'COMPLETED',
  'OVERDUE',
]);
export const LifecycleTaskStatusEnum = z.enum([
  'PENDING',
  'COMPLETED',
  'OVERDUE',
]);

export type LifecycleType = z.infer<typeof LifecycleTypeEnum>;
export type LifecycleStatus = z.infer<typeof LifecycleStatusEnum>;
export type LifecycleTaskStatus = z.infer<typeof LifecycleTaskStatusEnum>;
