import { z } from 'zod';
import { DateRangeQuerySchema } from './reports.query';

export const TurnoverReportQuerySchema = DateRangeQuerySchema;

export type TurnoverReportQuery = z.infer<typeof TurnoverReportQuerySchema>;
