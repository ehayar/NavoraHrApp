import { z } from 'zod';
import { UserRoleSchema } from '../employee/employee.contracts';

export const AddLifecycleTaskSchema = z.object({
  title: z.string().trim().min(1, 'Title is required'),
  description: z.string().trim().nullable().optional(),
  assignedRole: UserRoleSchema,
  dueDate: z.string().nullable().optional(),
});

export type AddLifecycleTaskRequest = z.infer<typeof AddLifecycleTaskSchema>;
