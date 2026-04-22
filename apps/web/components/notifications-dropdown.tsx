'use client';

import { Bell, CheckCheck } from 'lucide-react';
import { useRouter } from 'next/navigation';

import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useNotifications } from '@/hooks/use-notifications';
import {
  markAllNotificationsAsRead,
  markNotificationAsRead,
  type LifecycleNotification,
} from '@/lib/lifecycle.api';
import { cn } from '@/lib/utils';

function timeAgo(input: string) {
  const date = new Date(input);
  const diff = Date.now() - date.getTime();

  if (!Number.isFinite(diff) || diff < 0) return 'Just now';

  const minute = 60 * 1000;
  const hour = 60 * minute;
  const day = 24 * hour;

  if (diff < minute) return 'Just now';
  if (diff < hour) return `${Math.floor(diff / minute)}m ago`;
  if (diff < day) return `${Math.floor(diff / hour)}h ago`;
  return `${Math.floor(diff / day)}d ago`;
}

function getTargetPath(item: LifecycleNotification) {
  return item.checklistType === 'OFFBOARDING'
    ? '/checklist/todos?status=COMPLETED'
    : '/checklist/todos?status=COMPLETED';
}

export function NotificationsDropdown() {
  const router = useRouter();

  const {
    notifications,
    unreadCount,
    isLoading,
    mutateNotifications,
    mutateUnreadCount,
  } = useNotifications();

  async function handleOpenItem(item: LifecycleNotification) {
    if (!item.isRead) {
      try {
        await markNotificationAsRead(item.id);
      } finally {
        void mutateNotifications();
        void mutateUnreadCount();
      }
    }

    router.push(getTargetPath(item));
  }

  async function handleMarkAllRead(e: React.MouseEvent<HTMLButtonElement>) {
    e.preventDefault();
    e.stopPropagation();

    try {
      await markAllNotificationsAsRead();
    } finally {
      void mutateNotifications();
      void mutateUnreadCount();
    }
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className={cn(
            'relative h-10 w-10 rounded-full border shadow-sm',
            'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900',
            'dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800 dark:hover:text-white',
          )}
          aria-label="Notifications"
        >
          <Bell className="h-5 w-5" strokeWidth={2} />
          {unreadCount > 0 ? (
            <span className="absolute -right-1 -top-1 inline-flex min-h-5 min-w-5 items-center justify-center rounded-full bg-blue-600 px-1.5 text-[10px] font-semibold leading-none text-white dark:bg-cyan-400 dark:text-slate-950">
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          ) : null}
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="end"
        className={cn(
          'w-[380px] rounded-2xl p-0 shadow-xl',
          'border border-slate-200 bg-white',
          'dark:border-slate-700 dark:bg-slate-950',
        )}
      >
        <div className="flex items-center justify-between px-4 py-3">
          <DropdownMenuLabel className="p-0 text-sm font-semibold text-slate-900 dark:text-slate-100">
            Notifications
          </DropdownMenuLabel>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-8 gap-1.5 px-2 text-xs text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
            onClick={handleMarkAllRead}
            disabled={!notifications.some((item) => !item.isRead)}
          >
            <CheckCheck className="h-4 w-4" />
            Mark all read
          </Button>
        </div>

        <DropdownMenuSeparator className="m-0 bg-slate-200 dark:bg-slate-800" />

        <div className="max-h-[420px] overflow-y-auto p-2">
          {!isLoading && notifications.length === 0 ? (
            <div className="rounded-xl px-3 py-8 text-center text-sm text-slate-500 dark:text-slate-400">
              No notifications yet
            </div>
          ) : null}

          {notifications.map((item) => (
            <DropdownMenuItem
              key={item.id}
              onClick={() => handleOpenItem(item)}
              className={cn(
                'mb-2 flex cursor-pointer items-start gap-3 rounded-xl border px-3 py-3 focus:outline-none',
                item.isRead
                  ? 'border-slate-200 bg-slate-50 focus:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:focus:bg-slate-800'
                  : 'border-blue-200 bg-blue-50 focus:bg-blue-100 dark:border-cyan-900/60 dark:bg-slate-900 dark:focus:bg-slate-800',
              )}
            >
              <span
                className={cn(
                  'mt-1 h-2.5 w-2.5 shrink-0 rounded-full',
                  item.isRead
                    ? 'bg-slate-300 dark:bg-slate-600'
                    : 'bg-blue-600 dark:bg-cyan-400',
                )}
              />

              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-3">
                  <p className="line-clamp-2 text-sm font-medium text-slate-900 dark:text-slate-100">
                    {item.message ?? 'Task updated'}
                  </p>

                  <span className="shrink-0 text-[11px] text-slate-400 dark:text-slate-500">
                    {timeAgo(item.createdAt)}
                  </span>
                </div>

                <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                  {item.checklistType ? (
                    <span
                      className={cn(
                        'rounded-full px-2 py-0.5 font-medium',
                        item.checklistType === 'OFFBOARDING'
                          ? 'bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300'
                          : 'bg-blue-100 text-blue-700 dark:bg-cyan-500/15 dark:text-cyan-300',
                      )}
                    >
                      {item.checklistType === 'OFFBOARDING'
                        ? 'Offboarding'
                        : 'Onboarding'}
                    </span>
                  ) : null}

                  {item.employeeName ? (
                    <span className="text-slate-600 dark:text-slate-300">
                      {item.employeeName}
                    </span>
                  ) : null}

                  {item.taskName ? (
                    <span className="text-slate-500 dark:text-slate-400">
                      • {item.taskName}
                    </span>
                  ) : null}
                </div>
              </div>
            </DropdownMenuItem>
          ))}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
