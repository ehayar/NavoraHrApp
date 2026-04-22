import { z } from 'zod';
import { dateSchema } from '../common/date.schema';
import { DateRangeQuerySchema } from './reports.query';

export const OffboardingReportQuerySchema = DateRangeQuerySchema.extend({
  departmentId: z.uuid().optional(),
  branchId: z.uuid().optional(),
  reason: z.string().optional(), // if you track reason
});

export const OffboardingTrendPointSchema = z.object({
  period: z.string(),
  started: z.number(),
  completed: z.number(),
});

export const OffboardingBreakdownRowSchema = z.object({
  label: z.string(),
  started: z.number(),
  completed: z.number(),
  completionRate: z.number(), // 0..1
});

export const OffboardingReportResponseSchema = z.object({
  from: dateSchema.optional(),
  to: dateSchema.optional(),

  totals: z.object({
    started: z.number(),
    completed: z.number(),
    inProgress: z.number(),
    completionRate: z.number(), // 0..1
    avgCompletionDays: z.number().nullable(),
  }),

  trend: z.array(OffboardingTrendPointSchema),

  byDepartment: z.array(OffboardingBreakdownRowSchema),

  blockers: z.array(
    z.object({
      label: z.string(), // e.g. "IT equipment return"
      overdueCount: z.number(),
    }),
  ),

  recent: z.array(
    z.object({
      checklistInstanceId: z.uuid(),
      employeeId: z.uuid(),
      employeeName: z.string(),
      department: z.string().nullable(),
      startedAt: dateSchema.nullable(),
      completedAt: dateSchema.nullable(),
      status: z.enum(['IN_PROGRESS', 'COMPLETED', 'OVERDUE']),
      completionPercentage: z.number(), // 0..100
    }),
  ),
});

export type OffboardingReportQuery = z.infer<
  typeof OffboardingReportQuerySchema
>;
export type OffboardingReportResponse = z.infer<
  typeof OffboardingReportResponseSchema
>;
