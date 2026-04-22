import { z } from 'zod';
import { PaginationQuerySchema, SortOrderSchema } from './reports.query';
import { dateSchema } from '../common/date.schema';

export const EmployeeDataReportQuerySchema = PaginationQuerySchema.extend({
  search: z.string().optional(),
  departmentId: z.uuid().optional(),
  branchId: z.uuid().optional(),
  status: z.enum(['ACTIVE', 'ONBOARDING', 'OFFBOARDED']).optional(),

  // ✅ defaults make these optional in the inferred type
  sortBy: z.enum(['name', 'joinDate', 'status', 'department']).default('name'),
  sortOrder: SortOrderSchema.default('asc'),
});

export const EmployeeDataRowSchema = z.object({
  employeeId: z.uuid(),
  name: z.string(),
  email: z.string(), // keep as string; if you want strict email use z.email() in a different schema
  picture: z.string().nullable(),

  department: z.string().nullable(),
  branch: z.string().nullable(),

  jobTitle: z.string().nullable(),
  employeeType: z.string().nullable(),

  status: z.enum(['ACTIVE', 'ONBOARDING', 'OFFBOARDED']).nullable(),
  joinDate: dateSchema.nullable(),
});

export const EmployeeDataReportResponseSchema = z.object({
  data: z.array(EmployeeDataRowSchema),
  total: z.number(),
  page: z.number(),
  totalPages: z.number(),
});

export type EmployeeDataReportQuery = z.infer<
  typeof EmployeeDataReportQuerySchema
>;
export type EmployeeDataReportResponse = z.infer<
  typeof EmployeeDataReportResponseSchema
>;
