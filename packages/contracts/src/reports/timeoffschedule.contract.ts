import { z } from 'zod';
import { DateRangeQuerySchema } from './reports.query';
import { dateSchema } from '../common/date.schema';

export const TimeOffScheduleReportQuerySchema = DateRangeQuerySchema.extend({
  departmentId: z.uuid().optional(),
  branchId: z.uuid().optional(),
  employeeId: z.uuid().optional(),
  status: z.enum(['REQUESTED', 'APPROVED', 'REJECTED']).optional(),
});

export const TimeOffScheduleEventSchema = z.object({
  requestId: z.uuid(),
  employeeId: z.uuid(),
  employeeName: z.string(),
  department: z.string().nullable(),
  type: z.string().nullable(), // e.g. "Annual Leave"
  status: z.enum(['REQUESTED', 'APPROVED', 'REJECTED']),
  startDate: dateSchema,
  endDate: dateSchema,
  days: z.number().nullable(),
  picture: z.string().nullable(),
});

export const TimeOffScheduleDaySummarySchema = z.object({
  date: dateSchema,
  approvedCount: z.number(),
  pendingCount: z.number(),
  rejectedCount: z.number(),
});

export const TimeOffScheduleReportResponseSchema = z.object({
  from: dateSchema.optional(),
  to: dateSchema.optional(),
  daySummary: z.array(TimeOffScheduleDaySummarySchema),
  events: z.array(TimeOffScheduleEventSchema),
});

export type TimeOffScheduleReportQuery = z.infer<
  typeof TimeOffScheduleReportQuerySchema
>;
export type TimeOffScheduleReportResponse = z.infer<
  typeof TimeOffScheduleReportResponseSchema
>;
