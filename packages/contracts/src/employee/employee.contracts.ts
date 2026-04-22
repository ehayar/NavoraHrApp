import { z } from 'zod';

export const EmployeeTypeSchema = z.enum([
  'FULL_TIME',
  'PART_TIME',
  'CONTRACT',
  'INTERN',
]);

export const EmploymentStatusSchema = z.enum([
  'ACTIVE',
  'ONBOARDING',
  'OFFBOARDED',
]);

export const UserRoleSchema = z.enum([
  'SUPER_ADMIN',
  'ORG_ADMIN',
  'HR_ADMIN',
  'MANAGER',
  'EMPLOYEE',
]);

export const CreateEmployeeSchema = z.object({
  email: z.email(),
  name: z.string().min(1),

  organizationId: z.uuid().optional(),
  departmentId: z.uuid().optional(),

  roles: z.array(UserRoleSchema).min(1).default(['EMPLOYEE']),

  employment: z.object({
    jobTitle: z.string().min(1),
    employeeType: EmployeeTypeSchema,
    joinDate: z.coerce.date(),
    branchId: z.uuid().optional(),
    departmentId: z.uuid().optional(),
    status: EmploymentStatusSchema.default('ONBOARDING'),
  }),

  // Optional: create empty profile row
  createProfile: z.boolean().optional().default(true),
});

export type CreateEmployeeRequest = z.infer<typeof CreateEmployeeSchema>;
