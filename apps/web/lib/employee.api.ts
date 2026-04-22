import { apiPost, apiPatch, apiDelete, fetcher } from './api';
import type {
  CreateEmployeeRequest,
  ListEmployeesResponse,
  EmployeeListItem,
} from '@repo/contracts';

export type { EmployeeListItem, ListEmployeesResponse };

export const employeeApi = {
  create(dto: CreateEmployeeRequest) {
    return apiPost('/employee', dto);
  },

  list(params: {
    search?: string;
    page?: number;
    limit?: number;
    organizationId?: string;
    departmentId?: string;
    role?: string;
    status?: 'ACTIVE' | 'ONBOARDING' | 'OFFBOARDED';
  }) {
    const q = new URLSearchParams();

    if (params.search) q.set('search', params.search);
    if (params.organizationId) q.set('organizationId', params.organizationId);
    if (params.departmentId) q.set('departmentId', params.departmentId);
    if (params.role) q.set('role', params.role);
    if (params.status) q.set('status', params.status);

    q.set('page', String(params.page ?? 1));
    q.set('limit', String(params.limit ?? 10));

    return fetcher<ListEmployeesResponse>(`/employee?${q.toString()}`);
  },

  getById(employeeId: string) {
    return fetcher<{ data: any }>(`/employee/${employeeId}`);
  },

  activate(employeeId: string) {
    return apiPatch(`/employee/${employeeId}/activate`, {});
  },

  offboard(employeeId: string) {
    return apiPatch(`/employee/${employeeId}/offboard`, {});
  },

  delete(employeeId: string) {
    return apiDelete(`/employee/${employeeId}`);
  },
};
