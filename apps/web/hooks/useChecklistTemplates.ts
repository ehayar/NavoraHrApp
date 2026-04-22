'use client';

import { useCallback, useEffect, useState } from 'react';
import { checklistSettingsApi } from '../lib/checklist-settings.api';

export function useChecklistTemplates(query: any, enabled: boolean = true) {
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isMutating, setIsMutating] = useState(false);

  const load = useCallback(async () => {
    if (!enabled) return; // ✅ do nothing when disabled

    setIsLoading(true);
    setError(null);

    try {
      const res = await checklistSettingsApi.listTemplates(query);
      setData(res);
    } catch (e: any) {
      setError(e?.message ?? 'Failed to load templates');
    } finally {
      setIsLoading(false);
    }
  }, [query, enabled]);

  useEffect(() => {
    if (!enabled) return; // ✅ prevent auto-fetch
    load();
  }, [load, enabled]);

  const reload = useCallback(async () => {
    if (!enabled) return;
    await load();
  }, [enabled, load]);

  const createTemplate = useCallback(
    async (dto: any) => {
      setIsMutating(true);
      try {
        await checklistSettingsApi.createTemplate(dto);
        await load();
      } finally {
        setIsMutating(false);
      }
    },
    [load],
  );

  const updateTemplate = useCallback(
    async (id: string, dto: any) => {
      setIsMutating(true);
      try {
        await checklistSettingsApi.updateTemplate(id, dto);
        await load();
      } finally {
        setIsMutating(false);
      }
    },
    [load],
  );

  const deleteTemplate = useCallback(
    async (id: string) => {
      setIsMutating(true);
      try {
        await checklistSettingsApi.deleteTemplate(id);
        await load();
      } finally {
        setIsMutating(false);
      }
    },
    [load],
  );

  return {
    data,
    error,
    isLoading,
    isMutating,
    reload,
    createTemplate,
    updateTemplate,
    deleteTemplate,
  };
}
