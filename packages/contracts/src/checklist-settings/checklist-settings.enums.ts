import { z } from 'zod';

export const ChecklistTypeEnum = z.enum(['ONBOARDING', 'OFFBOARDING']);
export const TaskTypeEnum = z.enum([
  'GENERAL',
  'DOCUMENT',
  'APPROVAL',
  'MEETING',
]);
export const ChecklistSettingsUserRoleEnum = z.enum([
  'SUPER_ADMIN',
  'ORG_ADMIN',
  'HR_ADMIN',
  'MANAGER',
  'EMPLOYEE',
]);
export type ChecklistType = z.infer<typeof ChecklistTypeEnum>;
export type TaskType = z.infer<typeof TaskTypeEnum>;
export type ChecklistSettingsUserRole = z.infer<
  typeof ChecklistSettingsUserRoleEnum
>;
