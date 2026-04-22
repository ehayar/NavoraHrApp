import { z } from 'zod';

export const UpdateChecklistTodoStatusSchema = z.object({
  status: z.enum(['PENDING', 'COMPLETED']),
});

export type UpdateChecklistTodoStatusDto = z.infer<
  typeof UpdateChecklistTodoStatusSchema
>;
