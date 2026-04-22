import { z } from 'zod';
import { dateSchema } from '../common/date.schema';
import { DateRangeQuerySchema } from './reports.query';

export const OnboardingReportQuerySchema = DateRangeQuerySchema.extend({
  departmentId: z.uuid().optional(),
  branchId: z.uuid().optional(),
});

export const OnboardingTrendPointSchema = z.object({
  period: z.string(), // e.g. "2026-03" or "Week 10"
  started: z.number(),
  completed: z.number(),
});

export const OnboardingBreakdownRowSchema = z.object({
  label: z.string(), // department/branch/etc name
  started: z.number(),
  completed: z.number(),
  completionRate: z.number(), // 0..1
});

export const OnboardingReportResponseSchema = z.object({
  from: dateSchema.optional(),
  to: dateSchema.optional(),

  totals: z.object({
    started: z.number(),
    completed: z.number(),
    inProgress: z.number(),
    completionRate: z.number(), // 0..1
    avgCompletionDays: z.number().nullable(),
  }),

  trend: z.array(OnboardingTrendPointSchema),

  byDepartment: z.array(OnboardingBreakdownRowSchema),
  byRole: z.array(
    z.object({
      label: z.string(), // role name
      started: z.number(),
      completed: z.number(),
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

export type OnboardingReportQuery = z.infer<typeof OnboardingReportQuerySchema>;
export type OnboardingReportResponse = z.infer<
  typeof OnboardingReportResponseSchema
>;
