import { z } from 'zod';
import { DateRangeQuerySchema } from './reports.query';

export const TimeOffBalanceReportQuerySchema = DateRangeQuerySchema.extend({
  departmentId: z.uuid().optional(),
  branchId: z.uuid().optional(),
  employeeId: z.uuid().optional(),
});

export const TimeOffBalanceRowSchema = z.object({
  employeeId: z.uuid(),
  employeeName: z.string(),
  department: z.string().nullable(),
  policyName: z.string().nullable(), // e.g. Annual Leave
  balanceDays: z.number(),
  usedDays: z.number(),
  remainingDays: z.number(),
});

export const TimeOffBalanceReportResponseSchema = z.object({
  totals: z.object({
    employees: z.number(),
    totalRemainingDays: z.number(),
    totalUsedDays: z.number(),
  }),

  distribution: z.array(
    z.object({
      label: z.string(), // e.g. "0-5", "6-10", "11-20", "20+"
      value: z.number(),
    }),
  ),

  rows: z.array(TimeOffBalanceRowSchema),
});

export type TimeOffBalanceReportQuery = z.infer<
  typeof TimeOffBalanceReportQuerySchema
>;
export type TimeOffBalanceReportResponse = z.infer<
  typeof TimeOffBalanceReportResponseSchema
>;
