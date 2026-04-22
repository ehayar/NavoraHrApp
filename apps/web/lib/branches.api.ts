import { fetcher } from './api';
import type { BranchListQuery, BranchListResponse } from '@repo/contracts';

function toQueryString(query: Record<string, any>) {
  const sp = new URLSearchParams();
  Object.entries(query).forEach(([k, v]) => {
    if (v === undefined || v === null || v === '') return;
    sp.set(k, String(v));
  });
  const s = sp.toString();
  return s ? `?${s}` : '';
}

export const branchesApi = {
  list(query: BranchListQuery) {
    return fetcher<BranchListResponse>(
      `/branches${toQueryString(query as any)}`,
    );
  },
};
