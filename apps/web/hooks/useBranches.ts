'use client';

import { useCallback, useEffect, useState } from 'react';
import { branchesApi } from '../lib/branches.api';
import type { BranchListQuery, BranchListResponse } from '@repo/contracts';

export function useBranches(query: BranchListQuery) {
  const [data, setData] = useState<BranchListResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await branchesApi.list(query);
      setData(res);
    } catch (e: any) {
      setError(e?.message ?? 'Failed to load branches');
    } finally {
      setIsLoading(false);
    }
  }, [query]);

  useEffect(() => {
    load();
  }, [load]);

  return { data, isLoading, error, reload: load };
}
