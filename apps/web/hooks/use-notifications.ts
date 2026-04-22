'use client';

import useSWR from 'swr';
import {
  getMyNotifications,
  getUnreadNotificationsCount,
  type LifecycleNotification,
} from '@/lib/lifecycle.api';

export function useNotifications() {
  const notifications = useSWR<LifecycleNotification[]>(
    '/lifecycle/notifications',
    getMyNotifications,
    { refreshInterval: 15000 },
  );

  const unreadCount = useSWR<{ count: number }>(
    '/lifecycle/notifications/unread-count',
    getUnreadNotificationsCount,
    { refreshInterval: 15000 },
  );

  return {
    notifications: notifications.data ?? [],
    unreadCount: unreadCount.data?.count ?? 0,
    isLoading: notifications.isLoading || unreadCount.isLoading,
    mutateNotifications: notifications.mutate,
    mutateUnreadCount: unreadCount.mutate,
  };
}
