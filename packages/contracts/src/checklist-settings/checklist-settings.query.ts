import { z } from 'zod';
import { ChecklistTypeEnum } from './checklist-settings.enums';

export const ChecklistTemplateListQuerySchema = z.object({
  type: ChecklistTypeEnum,
  search: z.string().optional(),
  isActive: z.coerce.boolean().optional(),
  page: z.coerce.number().default(1),
  limit: z.coerce.number().default(10),
});

export type ChecklistTemplateListQuery = z.infer<
  typeof ChecklistTemplateListQuerySchema
>;
