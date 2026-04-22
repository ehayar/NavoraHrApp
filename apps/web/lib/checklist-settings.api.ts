import { fetcher, apiPost, apiPatch, apiDelete } from './api';
import { z } from 'zod';

import {
  // list
  ChecklistTemplateListQuerySchema,
  type ChecklistTemplateListQuery,
  ChecklistTemplateListResponseSchema,
  type ChecklistTemplateListResponse,

  // details
  ChecklistTemplateDetailsSchema,
  type ChecklistTemplateDetails,

  // create
  CreateChecklistTemplateSchema,
  type CreateChecklistTemplate,
  CreateChecklistTemplateTaskSchema,
  type CreateChecklistTemplateTask,

  // reorder
  ReorderChecklistTemplateTasksSchema,
  type ReorderChecklistTemplateTasks,
} from '@repo/contracts';

function toQueryString(
  query: Partial<Record<keyof ChecklistTemplateListQuery, unknown>>,
) {
  const sp = new URLSearchParams();
  Object.entries(query).forEach(([k, v]) => {
    if (v === undefined || v === null || v === '') return;
    sp.set(k, String(v));
  });
  const s = sp.toString();
  return s ? `?${s}` : '';
}

export const checklistSettingsApi = {
  async listTemplates(
    query: ChecklistTemplateListQuery,
  ): Promise<ChecklistTemplateListResponse> {
    // ✅ validate query locally too (keeps FE aligned with BE)
    const parsedQuery = ChecklistTemplateListQuerySchema.parse(query);

    const res = await fetcher<unknown>(
      `/checklist-templates${toQueryString(parsedQuery)}`,
    );

    // ✅ validate response shape (optional but safest)
    return ChecklistTemplateListResponseSchema.parse(res);
  },

  // ✅ details (accordion + details page)
  async getTemplateDetails(id: string): Promise<ChecklistTemplateDetails> {
    const res = await fetcher<unknown>(`/checklist-templates/${id}`);
    return ChecklistTemplateDetailsSchema.parse(res);
  },

  createTemplate(dto: CreateChecklistTemplate) {
    const parsed = CreateChecklistTemplateSchema.parse(dto);
    return apiPost(`/checklist-templates`, parsed);
  },

  updateTemplate(id: string, dto: Partial<CreateChecklistTemplate>) {
    // If you have UpdateChecklistTemplateSchema in contracts, use it instead.
    // You did not paste update.ts, so this is the safest non-any option for now.
    return apiPatch(`/checklist-templates/${id}`, dto);
  },

  deleteTemplate(id: string) {
    return apiDelete(`/checklist-templates/${id}`);
  },

  // ✅ tasks endpoints
  addTask(templateId: string, dto: CreateChecklistTemplateTask) {
    const parsed = CreateChecklistTemplateTaskSchema.parse(dto);
    return apiPost(`/checklist-templates/${templateId}/tasks`, parsed);
  },

  updateTask(
    templateId: string,
    templateTaskId: string,
    dto: Partial<CreateChecklistTemplateTask>,
  ) {
    // If you have UpdateChecklistTemplateTaskSchema in contracts, use it instead.
    // You didn’t paste it, so we avoid `any` and keep reasonable typing.
    return apiPatch(
      `/checklist-templates/${templateId}/tasks/${templateTaskId}`,
      dto,
    );
  },

  deleteTask(templateId: string, templateTaskId: string) {
    return apiDelete(
      `/checklist-templates/${templateId}/tasks/${templateTaskId}`,
    );
  },

  reorderTasks(templateId: string, dto: ReorderChecklistTemplateTasks) {
    const parsed = ReorderChecklistTemplateTasksSchema.parse(dto);
    return apiPatch(`/checklist-templates/${templateId}/tasks/reorder`, parsed);
  },
};
