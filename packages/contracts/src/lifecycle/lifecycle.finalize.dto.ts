import { z } from 'zod';
import { dateSchema } from '../common/date.schema';

export const FinalizeLifecycleResponseSchema = z.object({
  id: z.uuid(),
  status: z.enum(['IN_PROGRESS', 'COMPLETED', 'OVERDUE']),
  completedAt: dateSchema.nullable(),
  employmentStatus: z.enum(['ACTIVE', 'ONBOARDING', 'OFFBOARDED']).nullable(),
  remainingMandatoryTaskIds: z.array(z.string().uuid()),
});

export type FinalizeLifecycleResponse = z.infer<
  typeof FinalizeLifecycleResponseSchema
>;
