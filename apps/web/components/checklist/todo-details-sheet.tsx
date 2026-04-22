'use client';

import { useEffect, useMemo, useState } from 'react';
import { getTodoDetails } from '@/lib/checklist-api';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import { Separator } from '@/components/ui/separator';
import { CalendarDays, ClipboardList, User2 } from 'lucide-react';

type Props = {
  open: boolean;
  todoId: string | null;
  onOpenChange: (open: boolean) => void;
  onMarkComplete: (id: string) => Promise<void> | void;
  onReopen: (id: string) => Promise<void> | void;
  isUpdating: boolean;
};

function formatDate(value: string | Date | null | undefined): string {
  if (!value) return '—';
  const date = typeof value === 'string' ? new Date(value) : value;
  return new Intl.DateTimeFormat(undefined, {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

function initials(name: string | undefined): string {
  if (!name) return 'U';
  const parts = name.trim().split(/\s+/).slice(0, 2);
  return parts.map((p) => p.charAt(0).toUpperCase()).join('');
}

function Field({
  label,
  icon,
  children,
}: {
  label: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1">
      <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
        {icon}
        <span>{label}</span>
      </div>
      <div className="text-sm text-foreground">{children}</div>
    </div>
  );
}

function PersonRow({
  name,
  picture,
  subtitle,
}: {
  name?: string;
  picture?: string;
  subtitle?: string;
}) {
  return (
    <div className="flex items-center gap-3">
      <Avatar className="h-9 w-9">
        <AvatarImage src={picture ?? undefined} alt={name ?? 'User'} />
        <AvatarFallback>{initials(name)}</AvatarFallback>
      </Avatar>
      <div className="min-w-0">
        <div className="truncate text-sm font-medium text-foreground">
          {name ?? '—'}
        </div>
        {subtitle ? (
          <div className="truncate text-xs text-muted-foreground">
            {subtitle}
          </div>
        ) : null}
      </div>
    </div>
  );
}

export function TodoDetailsSheet({
  open,
  todoId,
  onOpenChange,
  onMarkComplete,
  onReopen,
  isUpdating,
}: Props) {
  const [isLoading, setIsLoading] = useState(false);
  const [details, setDetails] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  const canFetch = useMemo(() => open && !!todoId, [open, todoId]);

  useEffect(() => {
    if (!canFetch || !todoId) return;

    let alive = true;

    (async () => {
      setIsLoading(true);
      setError(null);
      try {
        const res = await getTodoDetails(todoId);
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
  }, [canFetch, todoId]);

  const status = details?.status as string | undefined;
  const type = details?.type as string | undefined;

  const primarySubtitle = type ? `${String(type).toLowerCase()}` : undefined;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full sm:max-w-xl p-0">
        {/* Header (Figma-like) */}
        <div className="px-6 pt-6 pb-4">
          <SheetHeader className="space-y-3">
            <div className="flex items-start justify-between gap-4">
              <SheetTitle className="text-xl font-semibold leading-snug text-foreground">
                {isLoading ? 'Loading…' : (details?.title ?? 'Task')}
              </SheetTitle>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {type ? (
                <Badge variant="secondary" className="capitalize">
                  {String(type).toLowerCase()}
                </Badge>
              ) : null}

              {status ? <Badge variant="secondary">{status}</Badge> : null}
            </div>
          </SheetHeader>
        </div>

        <Separator />

        {/* Body */}
        <div className="px-6 py-5 space-y-6">
          {isLoading ? (
            <div className="space-y-4">
              <Skeleton className="h-5 w-2/3" />
              <Skeleton className="h-4 w-1/2" />
              <Skeleton className="h-28 w-full" />
              <Skeleton className="h-16 w-full" />
            </div>
          ) : error ? (
            <div className="rounded-lg border border-destructive/20 bg-destructive/5 p-4 text-sm text-destructive">
              {error}
            </div>
          ) : details ? (
            <>
              {/* Small info grid like Figma */}
              <div className="grid gap-5 sm:grid-cols-2">
                <Field
                  label="Due Date"
                  icon={<CalendarDays className="h-4 w-4" />}
                >
                  {formatDate(details.dueDate)}
                </Field>

                <Field
                  label="Checklist"
                  icon={<ClipboardList className="h-4 w-4" />}
                >
                  <span className="capitalize">
                    {type ? String(type).toLowerCase() : '—'}
                  </span>
                </Field>
              </div>

              <Separator />

              <div className="space-y-5">
                <Field
                  label="Onboarding For"
                  icon={<User2 className="h-4 w-4" />}
                >
                  <PersonRow
                    name={details?.onboardingFor?.name}
                    picture={details?.onboardingFor?.picture}
                    subtitle={primarySubtitle}
                  />
                </Field>

                <Field label="Assignee" icon={<User2 className="h-4 w-4" />}>
                  <PersonRow
                    name={details?.assignee?.name ?? details?.assignedTo?.name}
                    picture={
                      details?.assignee?.picture ?? details?.assignedTo?.picture
                    }
                    subtitle={
                      details?.assignee?.email ?? details?.assignedTo?.email
                    }
                  />
                </Field>
              </div>

              <Separator />

              <div className="space-y-2">
                <div className="text-xs font-medium text-muted-foreground">
                  Notes
                </div>
                <div className="rounded-lg border bg-muted/30 p-4 text-sm leading-relaxed text-foreground">
                  {details?.description ?? '—'}
                </div>
              </div>
            </>
          ) : null}
        </div>

        {/* Sticky footer like Figma (always bottom) */}
        <div className="sticky bottom-0 border-t bg-background px-6 py-4">
          <SheetFooter className="gap-2 sm:justify-end">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>

            {todoId && status !== 'COMPLETED' ? (
              <Button
                onClick={() => onMarkComplete(todoId)}
                disabled={isUpdating}
              >
                Mark as Complete
              </Button>
            ) : todoId ? (
              <Button onClick={() => onReopen(todoId)} disabled={isUpdating}>
                Reopen
              </Button>
            ) : null}
          </SheetFooter>
        </div>
      </SheetContent>
    </Sheet>
  );
}
