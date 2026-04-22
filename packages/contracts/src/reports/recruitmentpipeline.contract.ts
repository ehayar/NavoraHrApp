import { z } from 'zod';
import { DateRangeQuerySchema } from './reports.query';
import { dateSchema } from '../common/date.schema';

export const RecruitmentPipelineReportQuerySchema = DateRangeQuerySchema.extend(
  {
    jobId: z.uuid().optional(),
    departmentId: z.uuid().optional(),
  },
);

export const PipelineStageSchema = z.object({
  stage: z.string(), // e.g. "Applied", "Screening", "Interview", "Offer", "Hired"
  count: z.number(),
});

export const RecruitmentPipelineJobRowSchema = z.object({
  jobId: z.uuid(),
  jobTitle: z.string(),
  department: z.string().nullable(),
  openedAt: dateSchema.nullable(),
  status: z.enum(['OPEN', 'ON_HOLD', 'CLOSED']).optional(),
  stages: z.array(PipelineStageSchema),
});

export const RecruitmentPipelineReportResponseSchema = z.object({
  totals: z.object({
    openJobs: z.number(),
    candidatesInPipeline: z.number(),
    hired: z.number(),
    avgTimeToHireDays: z.number().nullable(),
  }),

  overallStages: z.array(PipelineStageSchema),

  jobs: z.array(RecruitmentPipelineJobRowSchema),
});

export type RecruitmentPipelineReportQuery = z.infer<
  typeof RecruitmentPipelineReportQuerySchema
>;
export type RecruitmentPipelineReportResponse = z.infer<
  typeof RecruitmentPipelineReportResponseSchema
>;
