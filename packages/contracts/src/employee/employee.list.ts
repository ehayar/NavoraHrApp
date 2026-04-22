import { z } from 'zod';
import { EmploymentStatusSchema, UserRoleSchema } from './employee.contracts';

export const ListEmployeesQuerySchema = z.object({
  search: z.string().optional(),
  organizationId: z.uuid().optional(),
  departmentId: z.uuid().optional(),
  role: UserRoleSchema.optional(),
  status: EmploymentStatusSchema.optional(),

  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
});

export const ChecklistInstanceStatusSchema = z.enum([
  'IN_PROGRESS',
  'OVERDUE',
  'COMPLETED',
]);

export const AssignedChecklistSummarySchema = z.object({
  id: z.uuid(),
  status: ChecklistInstanceStatusSchema,
  templateName: z.string(),
  startedAt: z.string(),
  completedAt: z.string().nullable(),
});

export const AssignedChecklistsSchema = z.object({
  onboarding: AssignedChecklistSummarySchema.nullable(),
  offboarding: AssignedChecklistSummarySchema.nullable(),
});

export const EmployeeListItemSchema = z.object({
  id: z.uuid(),
  email: z.email(),
  name: z.string(),
  organizationId: z.uuid().nullable(),
  departmentId: z.uuid().nullable(),

  assignedChecklists: AssignedChecklistsSchema,

  employmentStatus: EmploymentStatusSchema.nullable(),
  jobTitle: z.string().nullable(),
  profilePictureUrl: z.string().nullable(),

  roles: z.array(z.object({ role: UserRoleSchema })),

  tasksTotal: z.number().int(),
  tasksCompleted: z.number().int(),

  canActivate: z.boolean(),
  canOffboard: z.boolean(),

  canAssignChecklist: z.boolean(),
  canAssignOnboarding: z.boolean(),
  canAssignOffboarding: z.boolean(),

  hasOnboardingChecklist: z.boolean(),
  hasOffboardingChecklist: z.boolean(),
  hasActiveOnboardingChecklist: z.boolean(),
  hasActiveOffboardingChecklist: z.boolean(),

  createdAt: z.string(),
  updatedAt: z.string(),
});

export const ListEmployeesResponseSchema = z.object({
  data: z.array(EmployeeListItemSchema),
  pagination: z.object({
    page: z.number().int(),
    limit: z.number().int(),
    total: z.number().int(),
    totalPages: z.number().int(),
  }),
});

export type ListEmployeesQuery = z.infer<typeof ListEmployeesQuerySchema>;
export type ListEmployeesResponse = z.infer<typeof ListEmployeesResponseSchema>;
export type EmployeeListItem = z.infer<typeof EmployeeListItemSchema>;
