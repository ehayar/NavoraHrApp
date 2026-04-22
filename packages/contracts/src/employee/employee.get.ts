import { z } from 'zod';
import {
  EmployeeTypeSchema,
  EmploymentStatusSchema,
  UserRoleSchema,
} from './employee.contracts';

// Params
export const GetEmployeeParamsSchema = z.object({
  id: z.string().uuid(),
});

// Pieces
export const EmployeeRoleAssignmentSchema = z.object({
  role: UserRoleSchema,
});

export const EmployeeProfileSchema = z.object({
  dateOfBirth: z.string().nullable(),
  gender: z.enum(['MALE', 'FEMALE', 'OTHER', 'PREFER_NOT_TO_SAY']).nullable(),
  bio: z.string().nullable(),
  phoneNumber: z.string().nullable(),
  street1: z.string().nullable(),
  street2: z.string().nullable(),
  city: z.string().nullable(),
  state: z.string().nullable(),
  postalCode: z.string().nullable(),
  country: z.string().nullable(),
  emergencyContactName: z.string().nullable(),
  emergencyContactPhone: z.string().nullable(),
  emergencyContactRelation: z.string().nullable(),
  nationality: z.string().nullable(),
  profilePictureUrl: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const EmployeeEmploymentSchema = z.object({
  id: z.string().uuid(),
  jobTitle: z.string(),
  employeeType: EmployeeTypeSchema,
  status: EmploymentStatusSchema,
  joinDate: z.string(),
  exitDate: z.string().nullable(),
  branchId: z.string().uuid().nullable(),
  departmentId: z.string().uuid().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const EmployeeDetailsSchema = z.object({
  id: z.string().uuid(),
  email: z.string().email(),
  name: z.string(),
  isConfirmed: z.boolean(),
  organizationId: z.string().uuid().nullable(),
  departmentId: z.string().uuid().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),

  roles: z.array(EmployeeRoleAssignmentSchema),
  profile: EmployeeProfileSchema.nullable(),
  employment: EmployeeEmploymentSchema.nullable(),
});

export const GetEmployeeResponseSchema = z.object({
  data: EmployeeDetailsSchema,
});

export type GetEmployeeParams = z.infer<typeof GetEmployeeParamsSchema>;
export type GetEmployeeResponse = z.infer<typeof GetEmployeeResponseSchema>;
export type EmployeeDetails = z.infer<typeof EmployeeDetailsSchema>;
