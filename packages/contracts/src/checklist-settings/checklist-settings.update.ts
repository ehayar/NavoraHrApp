import { z } from 'zod';
import {
  ChecklistSettingsUserRoleEnum,
  TaskTypeEnum,
} from './checklist-settings.enums';

export const UpdateChecklistTemplateSchema = z.object({
  name: z.string().min(1).optional(),
  description: z.string().nullable().optional(),
  isActive: z.boolean().optional(),
});

export const UpdateChecklistTemplateTaskSchema = z.object({
  name: z.string().min(1).optional(),
  description: z.string().nullable().optional(),
  mandatory: z.boolean().optional(),
  type: TaskTypeEnum.optional(),
  defaultDueDays: z.coerce.number().int().min(0).nullable().optional(),
  assignedRoles: z.array(ChecklistSettingsUserRoleEnum).min(1).optional(),
});

export type UpdateChecklistTemplate = z.infer<
  typeof UpdateChecklistTemplateSchema
>;
export type UpdateChecklistTemplateTask = z.infer<
  typeof UpdateChecklistTemplateTaskSchema
>;
