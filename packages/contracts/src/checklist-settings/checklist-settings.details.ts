import { z } from 'zod';
import {
  ChecklistTypeEnum,
  TaskTypeEnum,
  ChecklistSettingsUserRoleEnum,
} from './checklist-settings.enums';

export const ChecklistTemplateTaskSchema = z.object({
  templateTaskId: z.string(),
  taskTemplateId: z.string(),
  orderIndex: z.number(),
  name: z.string(),
  description: z.string().nullable(),
  mandatory: z.boolean(),
  type: TaskTypeEnum,
  defaultDueDays: z.number().nullable(),
  assignedRoles: z.array(ChecklistSettingsUserRoleEnum),
});

export const ChecklistTemplateDetailsSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string().nullable(),
  type: ChecklistTypeEnum,
  isActive: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
  tasks: z.array(ChecklistTemplateTaskSchema),
});

export type ChecklistTemplateTask = z.infer<typeof ChecklistTemplateTaskSchema>;
export type ChecklistTemplateDetails = z.infer<
  typeof ChecklistTemplateDetailsSchema
>;
