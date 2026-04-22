'use client';

import { useCallback, useEffect, useState } from 'react';
import { checklistSettingsApi } from '../lib/checklist-settings.api';

export function useChecklistTemplateDetails(templateId: string) {
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState<unknown>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isMutating, setIsMutating] = useState(false);

  const load = useCallback(async () => {
    if (!templateId) return;
    setIsLoading(true);
    setError(null);
    try {
      const res = await checklistSettingsApi.getTemplateDetails(templateId);
      setData(res);
    } catch (e) {
      setError(e);
    } finally {
      setIsLoading(false);
    }
  }, [templateId]);

  useEffect(() => {
    load();
  }, [load]);

  const addTask = useCallback(
    async (dto: any) => {
      setIsMutating(true);
      try {
        await checklistSettingsApi.addTask(templateId, dto);
        await load(); // ✅ always refresh details shape
      } finally {
        setIsMutating(false);
      }
    },
    [templateId, load],
  );

  const updateTask = useCallback(
    async (templateTaskId: string, dto: any) => {
      setIsMutating(true);
      try {
        await checklistSettingsApi.updateTask(templateId, templateTaskId, dto);
        await load(); // ✅ always refresh details shape
      } finally {
        setIsMutating(false);
      }
    },
    [templateId, load],
  );

  const deleteTask = useCallback(
    async (templateTaskId: string) => {
      setIsMutating(true);
      try {
        await checklistSettingsApi.deleteTask(templateId, templateTaskId);
        await load(); // ✅ always refresh details shape
      } finally {
        setIsMutating(false);
      }
    },
    [templateId, load],
  );

  const reorderTasks = useCallback(
    async (dto: any) => {
      setIsMutating(true);
      try {
        const res = await checklistSettingsApi.reorderTasks(templateId, dto);
        setData(res);
        return res;
      } finally {
        setIsMutating(false);
      }
    },
    [templateId],
  );

  return {
    data,
    error,
    isLoading,
    isMutating,
    reload: load,
    addTask,
    updateTask,
    deleteTask,
    reorderTasks,
  };
}
