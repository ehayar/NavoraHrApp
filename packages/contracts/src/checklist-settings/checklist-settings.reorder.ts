import { z } from 'zod';

export const ReorderChecklistTemplateTasksSchema = z.object({
  orderedTemplateTaskIds: z.array(z.string()).min(1),
});

export type ReorderChecklistTemplateTasks = z.infer<
  typeof ReorderChecklistTemplateTasksSchema
>;
