'use client';

import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import type {
  LifecycleDetails,
  LifecycleListItem,
  LifecycleStatus,
} from '@repo/contracts';
import {
  getLifecycleDetails,
  getLifecycleList,
  updateLifecycleTask,
  deleteLifecycleTask,
} from '@/lib/lifecycle.api';

import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { LifecycleTaskSheet } from '@/components/lifecycle/lifecycle-task-sheet';

import { Pencil, Trash2, Search, AlertTriangle } from 'lucide-react';

type StatusFilter = LifecycleStatus | 'all';
type StatusParam = 'IN_PROGRESS' | 'OVERDUE' | 'COMPLETED' | 'all';

function parseStatusParam(value: string | null): StatusFilter {
  if (
    value === 'COMPLETED' ||
    value === 'OVERDUE' ||
    value === 'IN_PROGRESS' ||
    value === 'all'
  ) {
    return value;
  }
  return 'IN_PROGRESS';
}

function initials(name: string | undefined): string {
  if (!name) return 'U';
  const parts = name.trim().split(/\s+/).slice(0, 2);
  return parts.map((p) => p.charAt(0).toUpperCase()).join('');
}

function formatDate(value: string | null | undefined): string {
  if (!value) return '—';
  const d = new Date(value);
  return new Intl.DateTimeFormat(undefined, {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(d);
}

function lifecycleBadgeVariant(
  status: LifecycleStatus,
): 'default' | 'secondary' | 'destructive' | 'outline' {
  switch (status) {
    case 'COMPLETED':
      return 'secondary';
    case 'OVERDUE':
      return 'destructive';
    case 'IN_PROGRESS':
    default:
      return 'outline';
  }
}

function taskBadgeClass(status: string): string {
  switch (status) {
    case 'COMPLETED':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    case 'OVERDUE':
      return 'bg-red-50 text-red-700 border-red-200';
    default:
      return 'bg-slate-50 text-slate-700 border-slate-200';
  }
}

export default function OnboardingPage() {
  const searchParams = useSearchParams();

  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [status, setStatus] = useState<StatusFilter>(() =>
    parseStatusParam(searchParams.get('status')),
  );

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [listLoading, setListLoading] = useState(true);
  const [listError, setListError] = useState<string | null>(null);
  const [items, setItems] = useState<LifecycleListItem[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const [openItem, setOpenItem] = useState<string | undefined>(undefined);
  const [detailsMap, setDetailsMap] = useState<
    Record<string, LifecycleDetails | undefined>
  >({});
  const [detailsLoading, setDetailsLoading] = useState<Record<string, boolean>>(
    {},
  );

  const [taskSheetOpen, setTaskSheetOpen] = useState(false);
  const [selectedLifecycleId, setSelectedLifecycleId] = useState<string | null>(
    null,
  );
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);

  useEffect(() => {
    const timeout = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 1500);

    return () => clearTimeout(timeout);
  }, [search]);

  const query = useMemo(
    () => ({
      type: 'ONBOARDING' as const,
      search: debouncedSearch.trim() || undefined,
      status: status === 'all' ? undefined : status,
      page,
      limit: pageSize,
    }),
    [debouncedSearch, status, page, pageSize],
  );

  async function loadList() {
    setListLoading(true);
    setListError(null);
    try {
      const res = await getLifecycleList(query);
      setItems(res.data ?? []);
      setTotal(res.total ?? 0);
      setTotalPages(res.totalPages ?? 1);
    } catch (e: any) {
      setListError(e?.message ?? 'Failed to load onboarding lifecycles');
    } finally {
      setListLoading(false);
    }
  }

  useEffect(() => {
    setPage(1);
  }, [status, pageSize]);

  useEffect(() => {
    const nextStatus = parseStatusParam(searchParams.get('status'));
    setStatus((current) => (current === nextStatus ? current : nextStatus));
  }, [searchParams]);

  useEffect(() => {
    loadList();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query.type, query.search, query.status, query.page, query.limit]);

  async function ensureDetails(id: string) {
    if (detailsMap[id]) return;
    setDetailsLoading((p) => ({ ...p, [id]: true }));
    try {
      const res = await getLifecycleDetails(id);
      setDetailsMap((p) => ({ ...p, [id]: res }));
    } finally {
      setDetailsLoading((p) => ({ ...p, [id]: false }));
    }
  }

  function openTask(lifecycleId: string, taskId: string) {
    setSelectedLifecycleId(lifecycleId);
    setSelectedTaskId(taskId);
    setTaskSheetOpen(true);
  }

  async function refreshDetails(lifecycleId: string) {
    const res = await getLifecycleDetails(lifecycleId);
    setDetailsMap((p) => ({ ...p, [lifecycleId]: res }));
    await loadList();
  }

  const startIndex = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const endIndex = Math.min(page * pageSize, total);

  return (
    <div className="space-y-6 p-4 sm:p-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold text-foreground">
          Checklist - Onboarding
        </h1>
        <p className="text-sm text-muted-foreground">
          These are some of the tasks that must be completed
        </p>
      </div>

      <Card className="overflow-hidden">
        <CardHeader className="space-y-4">
          <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <Select
                value={status}
                onValueChange={(v) => {
                  setStatus(v as StatusFilter);
                  setPage(1);
                }}
              >
                <SelectTrigger className="w-full cursor-pointer sm:w-56">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="IN_PROGRESS">In Progress</SelectItem>
                  <SelectItem value="OVERDUE">Overdue</SelectItem>
                  <SelectItem value="COMPLETED">Completed</SelectItem>
                  <SelectItem value="all">All</SelectItem>
                </SelectContent>
              </Select>

              <Button
                variant="outline"
                onClick={loadList}
                disabled={listLoading}
                className="w-full sm:w-auto"
              >
                Refresh
              </Button>
            </div>

            <div className="relative w-full xl:max-w-md">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                className="pl-9"
                placeholder="Search what you need"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                }}
              />
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          {listLoading ? (
            <div className="space-y-3">
              {[...Array(4)].map((_, i) => (
                <Skeleton key={i} className="h-20 w-full" />
              ))}
            </div>
          ) : listError ? (
            <div className="rounded-lg border border-destructive/20 bg-destructive/5 p-4 text-sm text-destructive">
              {listError}
            </div>
          ) : items.length === 0 ? (
            <div className="py-10 text-center text-sm text-muted-foreground">
              No onboarding items found.
            </div>
          ) : (
            <>
              <Accordion
                type="single"
                collapsible
                value={openItem}
                onValueChange={async (v) => {
                  setOpenItem(v || undefined);
                  if (v) await ensureDetails(v);
                }}
                className="space-y-4"
              >
                {items.map((li) => (
                  <AccordionItem
                    key={li.id}
                    value={li.id}
                    className="overflow-hidden rounded-xl border"
                  >
                    <AccordionTrigger className="px-4 py-4 hover:no-underline sm:px-5">
                      <div className="flex w-full flex-col gap-4">
                        <div className="flex items-start gap-3">
                          <Avatar className="h-10 w-10 shrink-0">
                            <AvatarImage
                              src={li.user.picture ?? undefined}
                              alt={li.user.name}
                            />
                            <AvatarFallback>
                              {initials(li.user.name)}
                            </AvatarFallback>
                          </Avatar>

                          <div className="min-w-0 flex-1">
                            <div className="wrap-break-word text-left text-sm font-semibold text-foreground sm:text-base">
                              {li.user.name}
                            </div>
                            <div className="mt-1 text-left text-xs text-muted-foreground sm:text-sm">
                              Join Date: {formatDate(li.user.joinDate)}
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                          <div className="flex flex-wrap items-center gap-2">
                            {li.status === 'OVERDUE' ? (
                              <Badge
                                variant={lifecycleBadgeVariant(li.status)}
                                className="gap-1"
                              >
                                <AlertTriangle className="h-3.5 w-3.5" />
                                Overdue
                              </Badge>
                            ) : (
                              <Badge variant={lifecycleBadgeVariant(li.status)}>
                                {li.status === 'IN_PROGRESS'
                                  ? 'In Progress'
                                  : li.status}
                              </Badge>
                            )}
                          </div>

                          <div className="w-full lg:max-w-sm">
                            <div className="mb-1 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                              <span>{li.completionPercentage}%</span>
                              <span>
                                {li.completedTasks}/{li.totalTasks} Completed
                              </span>
                            </div>
                            <Progress value={li.completionPercentage} />
                          </div>
                        </div>
                      </div>
                    </AccordionTrigger>

                    <AccordionContent className="px-4 pb-4 pt-0 sm:px-5">
                      <div className="space-y-4">
                        <Separator />

                        {detailsLoading[li.id] ? (
                          <div className="space-y-3">
                            {[...Array(6)].map((_, i) => (
                              <Skeleton key={i} className="h-12 w-full" />
                            ))}
                          </div>
                        ) : (
                          <>
                            <div className="hidden xl:block overflow-hidden rounded-lg border">
                              <Table>
                                <TableHeader>
                                  <TableRow>
                                    <TableHead>Task</TableHead>
                                    <TableHead className="w-40">
                                      Due Date
                                    </TableHead>
                                    <TableHead className="w-56">
                                      Assignee
                                    </TableHead>
                                    <TableHead className="w-32 text-right">
                                      Action
                                    </TableHead>
                                  </TableRow>
                                </TableHeader>

                                <TableBody>
                                  {(detailsMap[li.id]?.tasks ?? []).map((t) => (
                                    <TableRow key={t.id}>
                                      <TableCell>
                                        <div className="flex items-center gap-3">
                                          <span
                                            className={[
                                              'h-4 w-4 rounded-full border',
                                              t.status === 'COMPLETED'
                                                ? 'border-primary bg-primary'
                                                : t.status === 'OVERDUE'
                                                  ? 'border-red-500 bg-red-500'
                                                  : 'bg-background',
                                            ].join(' ')}
                                            aria-hidden="true"
                                          />
                                          <div className="min-w-0 flex items-center gap-2">
                                            <button
                                              type="button"
                                              className={[
                                                'cursor-pointer wrap-break-word text-left text-sm hover:no-underline',
                                                t.status === 'COMPLETED'
                                                  ? 'text-muted-foreground line-through'
                                                  : t.status === 'OVERDUE'
                                                    ? 'text-red-700'
                                                    : 'text-foreground',
                                              ].join(' ')}
                                              onClick={() =>
                                                openTask(li.id, t.id)
                                              }
                                            >
                                              {t.title}
                                            </button>
                                            <span
                                              className={`inline-flex shrink-0 items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${taskBadgeClass(
                                                t.status,
                                              )}`}
                                            >
                                              {t.status}
                                            </span>
                                          </div>
                                        </div>
                                      </TableCell>

                                      <TableCell
                                        className={[
                                          'text-sm',
                                          t.status === 'OVERDUE'
                                            ? 'font-medium text-red-600'
                                            : 'text-muted-foreground',
                                        ].join(' ')}
                                      >
                                        {formatDate(t.dueDate)}
                                      </TableCell>

                                      <TableCell>
                                        <div className="flex items-center gap-2">
                                          <Avatar className="h-8 w-8 shrink-0">
                                            <AvatarImage
                                              src={
                                                t.assignee.picture ?? undefined
                                              }
                                              alt={t.assignee.name}
                                            />
                                            <AvatarFallback>
                                              {initials(t.assignee.name)}
                                            </AvatarFallback>
                                          </Avatar>
                                          <span className="wrap-break-word text-sm text-foreground">
                                            {t.assignee.name}
                                          </span>
                                        </div>
                                      </TableCell>

                                      <TableCell className="text-right">
                                        <div className="flex justify-end gap-2">
                                          {t.canEdit ? (
                                            <Button
                                              variant="secondary"
                                              size="icon"
                                              className="h-9 w-9"
                                              onClick={() =>
                                                openTask(li.id, t.id)
                                              }
                                            >
                                              <Pencil className="h-4 w-4" />
                                            </Button>
                                          ) : null}

                                          {t.canDelete ? (
                                            <Button
                                              variant="destructive"
                                              size="icon"
                                              className="h-9 w-9"
                                              onClick={async (e) => {
                                                e.preventDefault();
                                                e.stopPropagation();
                                                await deleteLifecycleTask(
                                                  li.id,
                                                  t.id,
                                                );
                                                await refreshDetails(li.id);
                                              }}
                                            >
                                              <Trash2 className="h-4 w-4" />
                                            </Button>
                                          ) : null}

                                          {t.canComplete
                                            ? (() => {
                                                const employmentStatus =
                                                  detailsMap[li.id]?.user
                                                    ?.employmentStatus;
                                                const isLocked =
                                                  employmentStatus ===
                                                    'ACTIVE' &&
                                                  t.status === 'COMPLETED';

                                                return (
                                                  <Button
                                                    variant="outline"
                                                    className="h-9"
                                                    disabled={isLocked}
                                                    title={
                                                      isLocked
                                                        ? 'Reopen is disabled after employee activation'
                                                        : undefined
                                                    }
                                                    onClick={async () => {
                                                      const next =
                                                        t.status === 'COMPLETED'
                                                          ? 'PENDING'
                                                          : 'COMPLETED';
                                                      await updateLifecycleTask(
                                                        li.id,
                                                        t.id,
                                                        { status: next },
                                                      );
                                                      await refreshDetails(
                                                        li.id,
                                                      );
                                                    }}
                                                  >
                                                    {t.status === 'COMPLETED'
                                                      ? 'Reopen'
                                                      : 'Complete'}
                                                  </Button>
                                                );
                                              })()
                                            : null}
                                        </div>
                                      </TableCell>
                                    </TableRow>
                                  ))}
                                </TableBody>
                              </Table>
                            </div>

                            <div className="space-y-3 xl:hidden">
                              {(detailsMap[li.id]?.tasks ?? []).map((t) => {
                                const employmentStatus =
                                  detailsMap[li.id]?.user?.employmentStatus;
                                const isLocked =
                                  employmentStatus === 'ACTIVE' &&
                                  t.status === 'COMPLETED';

                                return (
                                  <div
                                    key={t.id}
                                    className="rounded-xl border bg-background p-4"
                                  >
                                    <div className="flex items-start gap-2">
                                      <span
                                        className={[
                                          'mt-1 h-3.5 w-3.5 shrink-0 rounded-full border',
                                          t.status === 'COMPLETED'
                                            ? 'border-primary bg-primary'
                                            : t.status === 'OVERDUE'
                                              ? 'border-red-500 bg-red-500'
                                              : 'bg-background',
                                        ].join(' ')}
                                        aria-hidden="true"
                                      />
                                      <div className="min-w-0 flex-1">
                                        <button
                                          type="button"
                                          className={[
                                            'cursor-pointer wrap-break-word text-left text-sm font-medium hover:no-underline',
                                            t.status === 'COMPLETED'
                                              ? 'text-muted-foreground line-through'
                                              : t.status === 'OVERDUE'
                                                ? 'text-red-700'
                                                : 'text-foreground',
                                          ].join(' ')}
                                          onClick={() => openTask(li.id, t.id)}
                                        >
                                          {t.title}
                                        </button>

                                        <div className="mt-2 flex flex-wrap gap-2">
                                          <span
                                            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${taskBadgeClass(
                                              t.status,
                                            )}`}
                                          >
                                            {t.status}
                                          </span>
                                        </div>
                                      </div>
                                    </div>

                                    <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                                      <div>
                                        <div className="text-xs text-muted-foreground">
                                          Due Date
                                        </div>
                                        <div
                                          className={[
                                            'text-sm',
                                            t.status === 'OVERDUE'
                                              ? 'font-medium text-red-600'
                                              : 'text-foreground',
                                          ].join(' ')}
                                        >
                                          {formatDate(t.dueDate)}
                                        </div>
                                      </div>

                                      <div>
                                        <div className="text-xs text-muted-foreground">
                                          Assignee
                                        </div>
                                        <div className="mt-1 flex items-center gap-2">
                                          <Avatar className="h-8 w-8 shrink-0">
                                            <AvatarImage
                                              src={
                                                t.assignee.picture ?? undefined
                                              }
                                              alt={t.assignee.name}
                                            />
                                            <AvatarFallback>
                                              {initials(t.assignee.name)}
                                            </AvatarFallback>
                                          </Avatar>
                                          <span className="min-w-0 wrap-break-word text-sm text-foreground">
                                            {t.assignee.name}
                                          </span>
                                        </div>
                                      </div>
                                    </div>

                                    <div className="mt-4 flex flex-wrap gap-2">
                                      {t.canEdit ? (
                                        <Button
                                          variant="secondary"
                                          size="sm"
                                          onClick={() => openTask(li.id, t.id)}
                                        >
                                          <Pencil className="mr-2 h-4 w-4" />
                                          Edit
                                        </Button>
                                      ) : null}

                                      {t.canDelete ? (
                                        <Button
                                          variant="destructive"
                                          size="sm"
                                          onClick={async (e) => {
                                            e.preventDefault();
                                            e.stopPropagation();
                                            await deleteLifecycleTask(
                                              li.id,
                                              t.id,
                                            );
                                            await refreshDetails(li.id);
                                          }}
                                        >
                                          <Trash2 className="mr-2 h-4 w-4" />
                                          Delete
                                        </Button>
                                      ) : null}

                                      {t.canComplete ? (
                                        <Button
                                          variant="outline"
                                          size="sm"
                                          disabled={isLocked}
                                          title={
                                            isLocked
                                              ? 'Reopen is disabled after employee activation'
                                              : undefined
                                          }
                                          onClick={async () => {
                                            const next =
                                              t.status === 'COMPLETED'
                                                ? 'PENDING'
                                                : 'COMPLETED';
                                            await updateLifecycleTask(
                                              li.id,
                                              t.id,
                                              {
                                                status: next,
                                              },
                                            );
                                            await refreshDetails(li.id);
                                          }}
                                        >
                                          {t.status === 'COMPLETED'
                                            ? 'Reopen'
                                            : 'Complete'}
                                        </Button>
                                      ) : null}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </>
                        )}
                      </div>
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>

              <div className="flex flex-col gap-3 border-t pt-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="text-sm text-muted-foreground">
                  Showing {startIndex} to {endIndex} of {total} entries
                </div>

                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-muted-foreground">Show</span>
                    <Select
                      value={String(pageSize)}
                      onValueChange={(v) => {
                        setPageSize(Number(v));
                        setPage(1);
                      }}
                    >
                      <SelectTrigger className="w-24">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="10">10</SelectItem>
                        <SelectItem value="20">20</SelectItem>
                        <SelectItem value="50">50</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      disabled={page <= 1 || listLoading}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                    >
                      Prev
                    </Button>

                    <Badge variant="secondary">{page}</Badge>

                    <Button
                      variant="outline"
                      disabled={page >= totalPages || listLoading}
                      onClick={() =>
                        setPage((p) => Math.min(totalPages, p + 1))
                      }
                    >
                      Next
                    </Button>
                  </div>
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      <LifecycleTaskSheet
        open={taskSheetOpen}
        lifecycleId={selectedLifecycleId}
        taskId={selectedTaskId}
        onOpenChange={setTaskSheetOpen}
        onUpdated={async () => {
          if (selectedLifecycleId) await refreshDetails(selectedLifecycleId);
        }}
      />
    </div>
  );
}
