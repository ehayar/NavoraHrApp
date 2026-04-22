import { z } from 'zod';
import { LifecycleTypeEnum, LifecycleStatusEnum } from './lifecycle.enums';

export const GetLifecycleQuerySchema = z.object({
  type: LifecycleTypeEnum,
  search: z.string().optional(),
  status: LifecycleStatusEnum.optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
});

export type GetLifecycleQuery = z.infer<typeof GetLifecycleQuerySchema>;
