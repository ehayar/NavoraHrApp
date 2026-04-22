import { z } from 'zod';
import { dateSchema } from '../common/date.schema';

export const HeadcountPointInTimeQuerySchema = z.object({
  at: dateSchema.optional(), // defaults to "today" on backend
});

export const HeadcountPointInTimeResponseSchema = z.object({
  at: dateSchema,
  total: z.number(),
  byDepartment: z.array(z.object({ label: z.string(), value: z.number() })),
  byEmployeeType: z.array(z.object({ label: z.string(), value: z.number() })),
});

export type HeadcountPointInTimeQuery = z.infer<
  typeof HeadcountPointInTimeQuerySchema
>;
export type HeadcountPointInTimeResponse = z.infer<
  typeof HeadcountPointInTimeResponseSchema
>;
