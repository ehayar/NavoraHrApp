import { z } from 'zod';

/**
 * Assignee
 */
export const TaskAssigneeSchema = z.object({
  id: z.string(),
  name: z.string(),
  picture: z.string().nullable(),
});

/**
 * Onboarding / Offboarding Employee
 */
export const OnboardingEmployeeSchema = z.object({
  id: z.string(),
  name: z.string(),
});

/**
 * Task Details Response
 */
export const GetTaskDetailsResponseSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string().nullable(),
  dueDate: z.date().nullable(),
  type: z.enum(['ONBOARDING', 'OFFBOARDING']),
  onboardingFor: OnboardingEmployeeSchema,
  assignee: TaskAssigneeSchema,
});

export type GetTaskDetailsResponseDto = z.infer<
  typeof GetTaskDetailsResponseSchema
>;
