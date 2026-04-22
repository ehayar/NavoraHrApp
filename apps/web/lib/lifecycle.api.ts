import { fetcher, apiPost, apiPatch, apiDelete } from './api';
import type {
  GetLifecycleQuery,
  LifecycleListResponse,
  LifecycleDetails,
  LifecycleTaskDetails,
  UpdateLifecycleTask,
  StartLifecycleRequest,
  AddLifecycleTaskRequest,
} from '@repo/contracts';

export const lifecycleApi = {
  start(dto: StartLifecycleRequest) {
    return apiPost('/lifecycle/start', dto);
  },

  addTask(lifecycleId: string, dto: AddLifecycleTaskRequest) {
    return apiPost(`/lifecycle/${lifecycleId}/tasks`, dto);
  },

  finalize(lifecycleId: string) {
    return apiPost(`/lifecycle/${lifecycleId}/finalize`, {});
  },
};

export async function getLifecycleList(query: GetLifecycleQuery) {
  const params = new URLSearchParams();
  params.set('type', query.type);

  if (query.search) params.set('search', query.search);
  if (query.status) params.set('status', query.status);

  params.set('page', String(query.page ?? 1));
  params.set('limit', String(query.limit ?? 10));

  return fetcher<LifecycleListResponse>(`/lifecycle?${params.toString()}`);
}

export async function getLifecycleDetails(id: string) {
  return fetcher<LifecycleDetails>(`/lifecycle/${id}`);
}

export async function getLifecycleTaskDetails(
  lifecycleId: string,
  taskId: string,
) {
  return fetcher<LifecycleTaskDetails>(
    `/lifecycle/${lifecycleId}/tasks/${taskId}`,
  );
}

export async function updateLifecycleTask(
  lifecycleId: string,
  taskId: string,
  dto: UpdateLifecycleTask,
) {
  return apiPatch(`/lifecycle/${lifecycleId}/tasks/${taskId}`, dto);
}

export async function deleteLifecycleTask(lifecycleId: string, taskId: string) {
  return apiDelete<void>(`/lifecycle/${lifecycleId}/tasks/${taskId}`);
}

export type LifecycleNotification = {
  id: string;
  message: string | null;
  status: string;
  isRead: boolean;
  readAt: string | null;
  createdAt: string;
  taskName: string | null;
  employeeName: string | null;
  checklistType: 'ONBOARDING' | 'OFFBOARDING' | null;
};

export async function getMyNotifications() {
  return fetcher<LifecycleNotification[]>('/lifecycle/notifications');
}

export async function getUnreadNotificationsCount() {
  return fetcher<{ count: number }>('/lifecycle/notifications/unread-count');
}

export async function markNotificationAsRead(notificationId: string) {
  return apiPatch<{ ok: true }>(
    `/lifecycle/notifications/${notificationId}/read`,
  );
}

export async function markAllNotificationsAsRead() {
  return apiPatch<{ ok: true }>('/lifecycle/notifications/read-all');
}
