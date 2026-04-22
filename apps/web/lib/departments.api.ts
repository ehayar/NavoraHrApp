import { fetcher } from './api';
import type {
  DepartmentListQuery,
  DepartmentListResponse,
} from '@repo/contracts';

function toQueryString(query: Record<string, any>) {
  const sp = new URLSearchParams();
  Object.entries(query).forEach(([k, v]) => {
    if (v === undefined || v === null || v === '') return;
    sp.set(k, String(v));
  });
  const s = sp.toString();
  return s ? `?${s}` : '';
}

export const departmentsApi = {
  list(query: DepartmentListQuery) {
    return fetcher<DepartmentListResponse>(
      `/departments${toQueryString(query as any)}`,
    );
  },
};
