import { z } from 'zod';
import { ChecklistTypeEnum } from './checklist-settings.enums';

export const ChecklistTemplateRowSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string().nullable(),
  type: ChecklistTypeEnum,
  isActive: z.boolean(),
  tasksCount: z.number(),
  updatedAt: z.string(),
});

export const ChecklistTemplateListResponseSchema = z.object({
  data: z.array(ChecklistTemplateRowSchema),
  total: z.number(),
  page: z.number(),
  totalPages: z.number(),
});

export type ChecklistTemplateRow = z.infer<typeof ChecklistTemplateRowSchema>;
export type ChecklistTemplateListResponse = z.infer<
  typeof ChecklistTemplateListResponseSchema
>;
