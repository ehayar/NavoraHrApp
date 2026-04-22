'use client';

import { useEffect, useMemo, useState } from 'react';
import { useChecklistTodos } from '@/hooks/use-checklist-todos';
import { TodoDetailsSheet } from '@/components/checklist/todo-details-sheet';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Search, AlertTriangle } from 'lucide-react';

type StatusFilter = 'all' | 'PENDING' | 'OVERDUE' | 'COMPLETED';
type TypeFilter = 'all' | 'ONBOARDING' | 'OFFBOARDING';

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

function statusBadgeClass(status: string | undefined) {
  switch (status) {
    case 'COMPLETED':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    case 'OVERDUE':
      return 'bg-red-50 text-red-700 border-red-200';
    case 'PENDING':
    default:
      return 'bg-slate-50 text-slate-700 border-slate-200';
  }
}

export default function ChecklistTodosPage() {
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [status, setStatus] = useState<StatusFilter>('PENDING');
  const [type, setType] = useState<TypeFilter>('all');

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [openDetails, setOpenDetails] = useState(false);
  const [selectedTodoId, setSelectedTodoId] = useState<string | null>(null);

  useEffect(() => {
    const timeout = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 1500);

    return () => clearTimeout(timeout);
  }, [search]);

  const params = useMemo(
    () => ({
      search: debouncedSearch.trim() || undefined,
      status: status === 'all' ? undefined : status,
      type: type === 'all' ? undefined : type,
      page,
      pageSize,
    }),
    [debouncedSearch, status, type, page, pageSize],
  );

  const {
    todos,
    pagination,
    isLoading,
    error,
    reload,
    setTaskStatus,
    isUpdatingTaskId,
  } = useChecklistTodos(params);

  const items = todos ?? [];
  const total = pagination?.total ?? items.length;
  const totalPages = pagination?.totalPages ?? 1;

  const startIndex = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const endIndex = Math.min(page * pageSize, total);

  function openTask(id: string) {
    setSelectedTodoId(id);
    setOpenDetails(true);
  }

  return (
    <div className="space-y-6 p-4 sm:p-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold text-foreground">
          Checklist - To Dos
        </h1>
        <p className="text-sm text-muted-foreground">
          These are some of the tasks that must be completed
        </p>
      </div>

      <Card className="overflow-hidden">
        <CardHeader className="space-y-4">
          <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
              <Select
                value={status}
                onValueChange={(v) => {
                  setStatus(v as StatusFilter);
                  setPage(1);
                }}
              >
                <SelectTrigger className="w-full sm:w-56">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All</SelectItem>
                  <SelectItem value="PENDING">Pending</SelectItem>
                  <SelectItem value="OVERDUE">Overdue</SelectItem>
                  <SelectItem value="COMPLETED">Completed</SelectItem>
                </SelectContent>
              </Select>

              <Select
                value={type}
                onValueChange={(v) => {
                  setType(v as TypeFilter);
                  setPage(1);
                }}
              >
                <SelectTrigger className="w-full sm:w-56">
                  <SelectValue placeholder="Checklist Type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All</SelectItem>
                  <SelectItem value="ONBOARDING">Onboarding</SelectItem>
                  <SelectItem value="OFFBOARDING">Offboarding</SelectItem>
                </SelectContent>
              </Select>

              <Button
                variant="outline"
                onClick={(e) => {
                  e.preventDefault();
                  reload();
                }}
                disabled={isLoading}
                className="w-full sm:w-auto"
              >
                Reload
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
          {isLoading ? (
            <div className="space-y-3">
              {[...Array(6)].map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : error ? (
            <div className="rounded-lg border border-destructive/20 bg-destructive/5 p-4 text-sm text-destructive">
              {error}
            </div>
          ) : items.length === 0 ? (
            <div className="py-10 text-center text-sm text-muted-foreground">
              No tasks found. Try adjusting your filters.
            </div>
          ) : (
            <>
              <div className="hidden lg:block rounded-lg border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Task</TableHead>
                      <TableHead className="w-48">Onboarding for</TableHead>
                      <TableHead className="w-40">Due Date</TableHead>
                      <TableHead className="w-64">Checklist</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {items.map((t: any) => (
                      <TableRow
                        key={t.id}
                        className="cursor-pointer"
                        onClick={() => openTask(t.id)}
                      >
                        <TableCell className="font-medium text-foreground">
                          <div className="flex items-center gap-2">
                            <span
                              className={
                                t.status === 'COMPLETED'
                                  ? 'line-through text-muted-foreground'
                                  : t.status === 'OVERDUE'
                                    ? 'text-red-700'
                                    : ''
                              }
                            >
                              {t.title}
                            </span>

                            {t.status ? (
                              <span
                                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${statusBadgeClass(
                                  t.status,
                                )}`}
                              >
                                {t.status === 'OVERDUE' ? (
                                  <AlertTriangle className="h-3 w-3" />
                                ) : null}
                                {t.status}
                              </span>
                            ) : null}
                          </div>
                        </TableCell>

                        <TableCell>
                          <div className="text-sm font-medium text-foreground">
                            {t.onboardingFor?.name ?? '—'}
                          </div>
                        </TableCell>

                        <TableCell
                          className={
                            t.status === 'OVERDUE'
                              ? 'text-sm font-medium text-red-600'
                              : 'text-sm text-muted-foreground'
                          }
                        >
                          {formatDate(t.dueDate)}
                        </TableCell>

                        <TableCell>
                          <div className="flex items-center gap-3">
                            <Avatar className="h-8 w-8">
                              <AvatarImage
                                src={t.assignedTo?.picture ?? undefined}
                                alt={t.assignedTo?.name ?? 'Assignee'}
                              />
                              <AvatarFallback>
                                {initials(t.assignedTo?.name)}
                              </AvatarFallback>
                            </Avatar>

                            <div className="leading-tight">
                              <div className="text-sm font-medium text-foreground">
                                {t.assignedTo?.name ?? '—'}
                              </div>
                              <div className="text-xs text-muted-foreground">
                                {t.type ? String(t.type).toLowerCase() : '—'}
                              </div>
                            </div>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              <div className="space-y-3 lg:hidden">
                {items.map((t: any) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => openTask(t.id)}
                    className="w-full rounded-xl border bg-background p-4 text-left transition hover:bg-muted/30"
                  >
                    <div className="flex flex-col gap-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <div
                            className={[
                              'wrap-break-word text-sm font-medium',
                              t.status === 'COMPLETED'
                                ? 'line-through text-muted-foreground'
                                : t.status === 'OVERDUE'
                                  ? 'text-red-700'
                                  : 'text-foreground',
                            ].join(' ')}
                          >
                            {t.title}
                          </div>

                          {t.status ? (
                            <div className="mt-2">
                              <span
                                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${statusBadgeClass(
                                  t.status,
                                )}`}
                              >
                                {t.status === 'OVERDUE' ? (
                                  <AlertTriangle className="h-3 w-3" />
                                ) : null}
                                {t.status}
                              </span>
                            </div>
                          ) : null}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div>
                          <div className="text-xs text-muted-foreground">
                            Onboarding for
                          </div>
                          <div className="text-sm font-medium text-foreground wrap-break-word">
                            {t.onboardingFor?.name ?? '—'}
                          </div>
                        </div>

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
                      </div>

                      <div>
                        <div className="text-xs text-muted-foreground">
                          Checklist
                        </div>
                        <div className="mt-1 flex items-center gap-3">
                          <Avatar className="h-8 w-8 shrink-0">
                            <AvatarImage
                              src={t.assignedTo?.picture ?? undefined}
                              alt={t.assignedTo?.name ?? 'Assignee'}
                            />
                            <AvatarFallback>
                              {initials(t.assignedTo?.name)}
                            </AvatarFallback>
                          </Avatar>

                          <div className="min-w-0">
                            <div className="wrap-break-word text-sm font-medium text-foreground">
                              {t.assignedTo?.name ?? '—'}
                            </div>
                            <div className="text-xs text-muted-foreground">
                              {t.type ? String(t.type).toLowerCase() : '—'}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </>
          )}

          {!isLoading && !error && total > 0 ? (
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
                    disabled={page <= 1 || isLoading}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    Prev
                  </Button>

                  <Badge variant="secondary">{page}</Badge>

                  <Button
                    variant="outline"
                    disabled={page >= totalPages || isLoading}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  >
                    Next
                  </Button>
                </div>
              </div>
            </div>
          ) : null}
        </CardContent>
      </Card>

      <TodoDetailsSheet
        open={openDetails}
        todoId={selectedTodoId}
        onOpenChange={setOpenDetails}
        isUpdating={!!selectedTodoId && isUpdatingTaskId === selectedTodoId}
        onMarkComplete={async (id: string) => {
          await setTaskStatus(id, 'COMPLETED');
        }}
        onReopen={async (id: string) => {
          await setTaskStatus(id, 'PENDING');
        }}
      />
    </div>
  );
}
