import { z } from 'zod';
import {
  ChecklistTypeEnum,
  TaskTypeEnum,
  ChecklistSettingsUserRoleEnum,
} from './checklist-settings.enums';

export const CreateChecklistTemplateSchema = z.object({
  type: ChecklistTypeEnum,
  name: z.string().min(1),
  description: z.string().optional(),
});

export const CreateChecklistTemplateTaskSchema = z.object({
  name: z.string().min(1),
  description: z.string().nullable().optional(),
  mandatory: z.boolean().default(true),
  type: TaskTypeEnum.default('GENERAL'),
  defaultDueDays: z.coerce.number().int().min(0).nullable().optional(),
  assignedRoles: z.array(ChecklistSettingsUserRoleEnum).min(1),
});

export type CreateChecklistTemplate = z.infer<
  typeof CreateChecklistTemplateSchema
>;
export type CreateChecklistTemplateTask = z.infer<
  typeof CreateChecklistTemplateTaskSchema
>;
