'use client';

import useSWR from 'swr';
import { useCallback, useState } from 'react';
import { getChecklistTodos, updateTaskStatus } from '@/lib/checklist-api';

type Params = {
  status?: 'PENDING' | 'COMPLETED' | 'OVERDUE' | 'IN_PROGRESS';
  type?: 'ONBOARDING' | 'OFFBOARDING';
  search?: string;
  page?: number;
  pageSize?: number;
};

export function useChecklistTodos(params: Params) {
  const [isUpdatingTaskId, setIsUpdatingTaskId] = useState<string | null>(null);

  // Build query object
  const query = {
    search: params.search,
    status: params.status,
    type: params.type,
    page: params.page ?? 1,
    limit: params.pageSize ?? 10,
  };

  // SWR key includes query params for caching
  const { data, error, isLoading, mutate } = useSWR(
    ['/checklist-todos', query],
    () => getChecklistTodos(query),
    {
      keepPreviousData: true,
      revalidateOnFocus: true,
    },
  );

  const setTaskStatus = useCallback(
    async (taskId: string, status: 'PENDING' | 'COMPLETED') => {
      setIsUpdatingTaskId(taskId);
      try {
        await updateTaskStatus(taskId, status);
        // Revalidate after update
        await mutate();
      } finally {
        setIsUpdatingTaskId(null);
      }
    },
    [mutate],
  );

  return {
    todos: data?.data ?? [],
    pagination: data?.pagination ?? null,
    isLoading,
    error,
    reload: mutate,
    setTaskStatus,
    isUpdatingTaskId,
  };
}
