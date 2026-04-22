import { z } from 'zod';
import { LifecycleTypeEnum } from './lifecycle.enums';

export const DocumentStatusSchema = z.enum([
  'UPLOADED',
  'APPROVED',
  'REJECTED',
]);

export const StartLifecycleSchema = z.object({
  employeeId: z.string().uuid(),
  checklistTemplateId: z.string().uuid(),
  type: LifecycleTypeEnum.default('ONBOARDING'),
});

export type StartLifecycleRequest = z.infer<typeof StartLifecycleSchema>;

export const CreateTaskDocumentSchema = z.object({
  fileUrl: z.string().url(),
  fileName: z.string().min(1),
  mimeType: z.string().optional(),
  fileSize: z.number().int().positive().optional(),
});

export type CreateTaskDocumentRequest = z.infer<
  typeof CreateTaskDocumentSchema
>;
