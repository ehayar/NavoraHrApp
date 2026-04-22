'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  getLifecycleTaskDetails,
  updateLifecycleTask,
} from '@/lib/lifecycle.api';
import {
  Sheet,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { CalendarDays, User2, ClipboardList } from 'lucide-react';

type Props = {
  open: boolean;
  lifecycleId: string | null;
  taskId: string | null;
  onOpenChange: (open: boolean) => void;
  onUpdated?: () => void;
};

function initials(name: string | undefined): string {
  if (!name) return 'U';
  const parts = name.trim().split(/\s+/).slice(0, 2);
  return parts.map((p) => p.charAt(0).toUpperCase()).join('');
}

function formatDate(value: string | null | undefined) {
  if (!value) return '—';
  const d = new Date(value);
  return new Intl.DateTimeFormat(undefined, {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(d);
}

export function LifecycleTaskSheet({
  open,
  lifecycleId,
  taskId,
  onOpenChange,
  onUpdated,
}: Props) {
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [details, setDetails] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  const canFetch = useMemo(
    () => open && !!lifecycleId && !!taskId,
    [open, lifecycleId, taskId],
  );

  useEffect(() => {
    if (!canFetch || !lifecycleId || !taskId) return;

    let alive = true;

    (async () => {
      setIsLoading(true);
      setError(null);
      try {
        const res = await getLifecycleTaskDetails(lifecycleId, taskId);
        if (!alive) return;
        setDetails(res);
      } catch (e: any) {
        if (!alive) return;
        setError(e?.message ?? 'Failed to load task details');
      } finally {
        if (!alive) return;
        setIsLoading(false);
      }
    })();

    return () => {
      alive = false;
    };
  }, [canFetch, lifecycleId, taskId]);

  async function setStatus(next: 'PENDING' | 'COMPLETED') {
    if (!lifecycleId || !taskId) return;
    setIsSaving(true);
    try {
      await updateLifecycleTask(lifecycleId, taskId, { status: next });
      onUpdated?.();
      // refresh drawer details
      const res = await getLifecycleTaskDetails(lifecycleId, taskId);
      setDetails(res);
    } finally {
      setIsSaving(false);
    }
  }

  const permissions = details?.permissions;
  //const readOnly = permissions?.readOnly === true;
  const canComplete = permissions?.canComplete === true;
  const canEdit = permissions?.canEdit === true;
  const canToggleComplete = canComplete || canEdit;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full sm:max-w-xl p-0">
        <div className="px-6 pt-6 pb-4">
          <SheetHeader className="space-y-3">
            <SheetTitle className="text-xl font-semibold leading-snug text-foreground">
              {isLoading ? 'Loading…' : (details?.task?.name ?? 'Task')}
            </SheetTitle>

            <div className="flex flex-wrap items-center gap-2">
              {details?.task?.typeLabel ? (
                <Badge variant="secondary">{details.task.typeLabel}</Badge>
              ) : null}
              {details?.status ? (
                <Badge variant="secondary">{details.status}</Badge>
              ) : null}
            </div>
          </SheetHeader>
        </div>

        <Separator />

        <div className="px-6 py-5 space-y-6">
          {isLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-5 w-2/3" />
              <Skeleton className="h-4 w-1/2" />
              <Skeleton className="h-24 w-full" />
            </div>
          ) : error ? (
            <div className="rounded-lg border border-destructive/20 bg-destructive/5 p-4 text-sm text-destructive">
              {error}
            </div>
          ) : details ? (
            <>
              <div className="grid gap-5 sm:grid-cols-2">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                    <CalendarDays className="h-4 w-4" />
                    Due Date
                  </div>
                  <div className="text-sm text-foreground">
                    {formatDate(details.dueDate)}
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                    <ClipboardList className="h-4 w-4" />
                    Checklist Type
                  </div>
                  <div className="text-sm text-foreground">
                    {String(details.checklistType).toLowerCase()}
                  </div>
                </div>
              </div>

              <Separator />

              <div className="space-y-2">
                <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                  <User2 className="h-4 w-4" />
                  Assignee
                </div>
                <div className="flex items-center gap-3">
                  <Avatar className="h-9 w-9">
                    <AvatarImage
                      src={details.assignee?.picture ?? undefined}
                      alt={details.assignee?.name ?? 'Assignee'}
                    />
                    <AvatarFallback>
                      {initials(details.assignee?.name)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium text-foreground">
                      {details.assignee?.name ?? '—'}
                    </div>
                    <div className="truncate text-xs text-muted-foreground">
                      {details.assignee?.email ?? ''}
                    </div>
                  </div>
                </div>
              </div>

              <Separator />

              <div className="space-y-2">
                <div className="text-xs font-medium text-muted-foreground">
                  Description
                </div>
                <div className="rounded-lg border bg-muted/30 p-4 text-sm leading-relaxed text-foreground">
                  {details.task?.description ?? '—'}
                </div>
              </div>
            </>
          ) : null}
        </div>

        <div className="sticky bottom-0 border-t bg-background px-6 py-4">
          <SheetFooter className="gap-2 sm:justify-end">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>

            {details?.status !== 'COMPLETED' ? (
              <Button
                disabled={isSaving || !canToggleComplete}
                onClick={() => setStatus('COMPLETED')}
              >
                Mark as Complete
              </Button>
            ) : (
              <Button
                disabled={isSaving || !canToggleComplete}
                onClick={() => setStatus('PENDING')}
              >
                Reopen
              </Button>
            )}
          </SheetFooter>
        </div>
      </SheetContent>
    </Sheet>
  );
}
