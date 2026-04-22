'use client';

import { useCallback, useEffect, useState } from 'react';
import { departmentsApi } from '../lib/departments.api';
import type {
  DepartmentListQuery,
  DepartmentListResponse,
} from '@repo/contracts';

export function useDepartments(query: DepartmentListQuery) {
  const [data, setData] = useState<DepartmentListResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await departmentsApi.list(query);
      setData(res);
    } catch (e: any) {
      setError(e?.message ?? 'Failed to load departments');
    } finally {
      setIsLoading(false);
    }
  }, [query]);

  useEffect(() => {
    load();
  }, [load]);

  return { data, isLoading, error, reload: load };
}
