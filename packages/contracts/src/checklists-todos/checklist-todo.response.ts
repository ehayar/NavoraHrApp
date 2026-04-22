import { z } from 'zod';
import { dateSchema } from '../common/date.schema';

/**
 * Enums (match Prisma enums)
 */
export const TaskStatusSchema = z.enum(['PENDING', 'COMPLETED', 'OVERDUE']);

export const ChecklistTypeSchema = z.enum(['ONBOARDING', 'OFFBOARDING']);

/**
 * Assigned User
 */
export const AssignedUserSchema = z.object({
  id: z.string(),
  name: z.string(),
  picture: z.string().nullable(),
});

/**
 * Onboarding / Offboarding Employee (NEW)
 */
export const OnboardingForSchema = z
  .object({
    id: z.string(),
    name: z.string(),
  })
  .nullable();

/**
 * Single Task Item
 */
export const ChecklistTodoItemSchema = z.object({
  id: z.string(),
  title: z.string(),
  dueDate: dateSchema.nullable(), // accepts string | Date | null
  status: TaskStatusSchema,
  type: ChecklistTypeSchema,

  // ✅ NEW FIELD
  onboardingFor: OnboardingForSchema,

  assignedTo: AssignedUserSchema,
});

/**
 * Pagination
 */
export const PaginationSchema = z.object({
  total: z.number(),
  page: z.number(),
  limit: z.number(),
  totalPages: z.number(),
});

/**
 * Full Response
 */
export const GetChecklistTodosResponseSchema = z.object({
  data: z.array(ChecklistTodoItemSchema),
  pagination: PaginationSchema,
});

export type GetChecklistTodosResponseDto = z.infer<
  typeof GetChecklistTodosResponseSchema
>;

export const UpdateChecklistTodoResponseSchema = z.object({
  id: z.string(),
  status: TaskStatusSchema,
  completedAt: dateSchema.nullable(),
});

export type UpdateChecklistTodoResponseDto = z.infer<
  typeof UpdateChecklistTodoResponseSchema
>;
