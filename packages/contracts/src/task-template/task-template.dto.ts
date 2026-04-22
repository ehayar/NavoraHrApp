import { z } from 'zod';
import {
  TaskTypeEnum,
  ChecklistSettingsUserRoleEnum,
} from '../checklist-settings';

export const CreateTaskTemplateSchema = z.object({
  name: z.string().min(1),
  description: z.string().nullable().optional(),
  type: TaskTypeEnum.default('GENERAL'),
  mandatory: z.boolean().default(true),
  isActive: z.boolean().default(true),
  assignedRoles: z.array(ChecklistSettingsUserRoleEnum).default(['EMPLOYEE']),
});

export const UpdateTaskTemplateSchema = CreateTaskTemplateSchema.partial();

export type CreateTaskTemplateRequest = z.infer<
  typeof CreateTaskTemplateSchema
>;
export type UpdateTaskTemplateRequest = z.infer<
  typeof UpdateTaskTemplateSchema
>;
