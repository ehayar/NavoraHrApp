'use client';

import React, { useMemo, useState, use as usePromise } from 'react';
import Link from 'next/link';
import { ChevronDown, Pencil, Trash2 } from 'lucide-react';

import { useChecklistTemplateDetails } from '../../../../../hooks/useChecklistTemplateDetails';
import EditTaskModal from './EditTaskModal';
import AddTaskModal from './AddTaskModal';
import DeleteTaskModal from './DeleteTaskModal';

type TaskType = 'GENERAL' | 'DOCUMENT' | 'APPROVAL' | 'MEETING';

function taskTypeBadgeClass(type: TaskType) {
  switch (type) {
    case 'GENERAL':
      return 'border-slate-200 bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100';
    case 'DOCUMENT':
      return 'border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-500/25 dark:bg-blue-500/15 dark:text-blue-300';
    case 'APPROVAL':
      return 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-500/25 dark:bg-amber-500/15 dark:text-amber-300';
    case 'MEETING':
      return 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/25 dark:bg-emerald-500/15 dark:text-emerald-300';
    default:
      return 'border-slate-200 bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100';
  }
}

function IconBtn({
  title,
  onClick,
  danger,
}: {
  title: string;
  onClick: () => void;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      className={[
        'inline-flex h-9 w-9 items-center justify-center rounded-lg border transition',
        danger
          ? 'border-red-200 bg-red-50 text-red-600 hover:bg-red-100 dark:border-red-500/25 dark:bg-red-500/10 dark:text-red-300 dark:hover:bg-red-500/15'
          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800',
      ].join(' ')}
    >
      {danger ? <Trash2 className="h-4 w-4" /> : <Pencil className="h-4 w-4" />}
    </button>
  );
}

export default function TemplateDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: templateId } = usePromise(params);

  const { data, isLoading, error, updateTask, deleteTask, addTask } =
    useChecklistTemplateDetails(templateId);

  const [search, setSearch] = useState('');
  const [openTaskId, setOpenTaskId] = useState<string | null>(null);
  const [editTask, setEditTask] = useState<any>(null);
  const [openAddTask, setOpenAddTask] = useState(false);
  const [deleteTaskState, setDeleteTaskState] = useState<{
    id: string;
    name: string;
  } | null>(null);

  const tasks = useMemo(() => {
    const all = (data as any)?.tasks ?? [];
    if (!search.trim()) return all;
    const s = search.toLowerCase();
    return all.filter((t: any) => (t.name ?? '').toLowerCase().includes(s));
  }, [data, search]);

  if (isLoading) {
    return (
      <div className="mx-auto w-full max-w-6xl p-4 sm:p-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
          Loading...
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto w-full max-w-6xl p-4 sm:p-6">
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700 dark:border-red-500/25 dark:bg-red-500/10 dark:text-red-300">
          Failed to load template.
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="mx-auto w-full max-w-6xl p-4 sm:p-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
          Template not found.
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 p-4 sm:p-6">
      <div className="flex items-center justify-between">
        <Link
          href="/checklist-settings/checklist-templates"
          className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
        >
          ← Back to templates
        </Link>
      </div>

      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            Settings / Checklist / Templates
          </div>

          <h1 className="mt-1 break-words text-2xl font-semibold text-slate-900 dark:text-white">
            {(data as any).name}
          </h1>

          <div className="mt-2 flex flex-wrap gap-2 text-sm">
            <span className="inline-flex rounded-full border border-slate-200 bg-slate-100 px-2 py-1 text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
              {(data as any).type}
            </span>
            <span
              className={[
                'inline-flex rounded-full border px-2 py-1 text-xs',
                (data as any).isActive
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/25 dark:bg-emerald-500/15 dark:text-emerald-300'
                  : 'border-slate-200 bg-slate-100 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400',
              ].join(' ')}
            >
              {(data as any).isActive ? 'Active' : 'Inactive'}
            </span>
          </div>

          {(data as any).description ? (
            <p className="mt-3 max-w-3xl break-words text-sm text-slate-700 dark:text-slate-200">
              {(data as any).description}
            </p>
          ) : null}
        </div>

        <button
          type="button"
          onClick={() => setOpenAddTask(true)}
          className="w-full rounded-lg bg-primary px-4 py-2 text-sm text-primary-foreground transition hover:bg-primary/90 lg:w-auto"
        >
          + Add Task
        </button>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-950">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="text-sm font-semibold text-slate-900 dark:text-white">
            Template tasks
          </div>

          <input
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-primary/30 focus:ring-2 focus:ring-indigo-100 lg:w-80 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:ring-cyan-500/20"
            placeholder="Search tasks..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="mt-4 space-y-3">
          {tasks.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
              No tasks found.
            </div>
          ) : (
            tasks.map((t: any) => {
              const tid = t.templateTaskId ?? t.id;
              const expanded = openTaskId === tid;

              return (
                <div
                  key={tid}
                  className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950"
                >
                  <div className="hidden items-start justify-between gap-4 px-4 py-4 sm:flex">
                    <button
                      type="button"
                      className="min-w-0 flex-1 text-left"
                      onClick={() => setOpenTaskId(expanded ? null : tid)}
                    >
                      <div className="flex items-start gap-3">
                        <div className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-900">
                          <ChevronDown
                            className={[
                              'h-4 w-4 text-slate-600 transition-transform dark:text-slate-300',
                              expanded ? 'rotate-180' : '',
                            ].join(' ')}
                          />
                        </div>

                        <div className="min-w-0">
                          <div className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                            {t.name}
                          </div>
                          {t.description ? (
                            <div className="mt-1 line-clamp-1 text-xs text-slate-500 dark:text-slate-400">
                              {t.description}
                            </div>
                          ) : null}
                        </div>
                      </div>
                    </button>

                    <div className="flex shrink-0 items-center gap-2">
                      <span
                        className={[
                          'rounded-full border px-2 py-1 text-xs font-medium',
                          taskTypeBadgeClass(t.type as TaskType),
                        ].join(' ')}
                      >
                        {t.type}
                      </span>

                      <IconBtn
                        title="Edit"
                        onClick={() =>
                          setEditTask({
                            templateTaskId: tid,
                            taskTemplateId: t.taskTemplateId,
                            name: t.name,
                            type: t.type,
                            description: t.description,
                            defaultDueDays: t.defaultDueDays,
                            assignedRoles: t.assignedRoles ?? [],
                            mandatory: t.mandatory,
                          })
                        }
                      />

                      <IconBtn
                        title="Delete"
                        danger
                        onClick={() =>
                          setDeleteTaskState({
                            id: tid,
                            name: t.name,
                          })
                        }
                      />
                    </div>
                  </div>

                  <div className="space-y-3 px-4 py-4 sm:hidden">
                    <div className="flex items-start justify-between gap-3">
                      <button
                        type="button"
                        className="min-w-0 flex-1 text-left"
                        onClick={() => setOpenTaskId(expanded ? null : tid)}
                      >
                        <div className="flex items-start gap-3">
                          <div className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-900">
                            <ChevronDown
                              className={[
                                'h-4 w-4 text-slate-600 transition-transform dark:text-slate-300',
                                expanded ? 'rotate-180' : '',
                              ].join(' ')}
                            />
                          </div>

                          <div className="min-w-0">
                            <div className="break-words text-sm font-semibold text-slate-900 dark:text-white">
                              {t.name}
                            </div>
                            {t.description ? (
                              <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                                {t.description}
                              </div>
                            ) : null}
                          </div>
                        </div>
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={[
                          'rounded-full border px-2 py-1 text-xs font-medium',
                          taskTypeBadgeClass(t.type as TaskType),
                        ].join(' ')}
                      >
                        {t.type}
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setEditTask({
                            templateTaskId: tid,
                            taskTemplateId: t.taskTemplateId,
                            name: t.name,
                            type: t.type,
                            description: t.description,
                            defaultDueDays: t.defaultDueDays,
                            assignedRoles: t.assignedRoles ?? [],
                            mandatory: t.mandatory,
                          })
                        }
                        className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
                      >
                        <Pencil className="h-4 w-4" />
                        Edit
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setDeleteTaskState({
                            id: tid,
                            name: t.name,
                          })
                        }
                        className="inline-flex items-center justify-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 transition hover:bg-red-100 dark:border-red-500/25 dark:bg-red-500/10 dark:text-red-300 dark:hover:bg-red-500/15"
                      >
                        <Trash2 className="h-4 w-4" />
                        Delete
                      </button>
                    </div>
                  </div>

                  {expanded ? (
                    <div className="px-4 pb-4">
                      <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-800 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100">
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
                          <div className="md:col-span-6">
                            <div className="text-xs text-slate-500 dark:text-slate-400">
                              Task name
                            </div>
                            <div className="break-words font-medium">
                              {t.name}
                            </div>
                          </div>

                          <div className="md:col-span-3">
                            <div className="text-xs text-slate-500 dark:text-slate-400">
                              Assignee type
                            </div>
                            <div className="break-words text-sm">
                              {(t.assignedRoles ?? []).join(', ') || '-'}
                            </div>
                          </div>

                          <div className="md:col-span-3">
                            <div className="text-xs text-slate-500 dark:text-slate-400">
                              Due date (days)
                            </div>
                            <div className="text-sm">
                              {t.defaultDueDays ?? '-'}
                            </div>
                          </div>
                        </div>

                        {t.description ? (
                          <div>
                            <div className="text-xs text-slate-500 dark:text-slate-400">
                              Description
                            </div>
                            <div className="whitespace-pre-wrap break-words text-sm">
                              {t.description}
                            </div>
                          </div>
                        ) : null}
                      </div>
                    </div>
                  ) : null}
                </div>
              );
            })
          )}
        </div>
      </div>

      {editTask ? (
        <EditTaskModal
          task={editTask}
          onClose={() => setEditTask(null)}
          onSave={async (templateTaskId, dto) => {
            await updateTask(templateTaskId, dto);
          }}
        />
      ) : null}

      {openAddTask ? (
        <AddTaskModal
          task={{
            templateTaskId: '',
            taskTemplateId: '',
            name: '',
            type: 'GENERAL',
            description: '',
            defaultDueDays: undefined,
            assignedRoles: [],
            mandatory: false,
          }}
          onClose={() => setOpenAddTask(false)}
          onSave={async (_, dto) => {
            await addTask(dto);
          }}
        />
      ) : null}

      {deleteTaskState ? (
        <DeleteTaskModal
          taskName={deleteTaskState.name}
          onClose={() => setDeleteTaskState(null)}
          onConfirm={async () => {
            await deleteTask(deleteTaskState.id);
          }}
        />
      ) : null}
    </div>
  );
}
