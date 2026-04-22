import { z } from 'zod';
import { dateSchema } from '../common';

export const turnoverReportItemSchema = z.object({
  employeeId: z.string(),
  employeeName: z.string(),
  department: z.string().nullable(),
  jobTitle: z.string().nullable(),
  employeeType: z.string().nullable(),
  joinDate: dateSchema.nullable(),
  exitDate: dateSchema.nullable(),
  reason: z.string().nullable(),
});

export const turnoverTrendSchema = z.object({
  period: z.string(),
  turnoverRate: z.number(),
  exitCount: z.number(),
  headcount: z.number(),
});

export const turnoverReportResponseSchema = z.object({
  recent: z.array(turnoverReportItemSchema),
  trend: z.array(turnoverTrendSchema),
  summary: z.object({
    totalExits: z.number(),
    avgTurnoverRate: z.number(),
  }),
});

export type TurnoverReportItem = z.infer<typeof turnoverReportItemSchema>;
export type TurnoverTrend = z.infer<typeof turnoverTrendSchema>;
export type TurnoverReportResponse = z.infer<
  typeof turnoverReportResponseSchema
>;
