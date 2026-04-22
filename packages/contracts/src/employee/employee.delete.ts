import { z } from 'zod';

export const DeleteEmployeeParamsSchema = z.object({
  id: z.string().uuid(),
});

export const DeleteEmployeeResponseSchema = z.object({
  data: z.object({
    id: z.string().uuid(),
    deleted: z.literal(true),
  }),
});

export type DeleteEmployeeParams = z.infer<typeof DeleteEmployeeParamsSchema>;
export type DeleteEmployeeResponse = z.infer<
  typeof DeleteEmployeeResponseSchema
>;
