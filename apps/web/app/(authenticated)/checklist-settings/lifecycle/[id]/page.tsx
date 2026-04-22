'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { ArrowLeft, Plus, Trash2 } from 'lucide-react';

import AddLifecycleTaskModal from './AddLifecycleTaskModal';

import {
  getLifecycleDetails,
  updateLifecycleTask,
  deleteLifecycleTask,
} from '@/lib/lifecycle.api';

function StatusBadge({ status }: { status: string }) {
  const color =
    status === 'COMPLETED'
      ? 'bg-emerald-500/15 text-emerald-300'
      : status === 'OVERDUE'
        ? 'bg-red-100 text-red-300'
        : 'bg-amber-500/15 text-amber-300';

  return (
    <span className={`rounded-full px-2 py-1 text-xs ${color}`}>{status}</span>
  );
}

export default function LifecycleDetailsPage() {
  const params = useParams<{ id: string }>();
  const lifecycleId = params?.id;

  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [showAddTask, setShowAddTask] = useState(false);

  async function load() {
    if (!lifecycleId) return;

    setLoading(true);

    try {
      const res = await getLifecycleDetails(lifecycleId);
      setData(res);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, [lifecycleId]);

  async function toggleStatus(taskId: string, status: string) {
    await updateLifecycleTask(lifecycleId, taskId, {
      status: status === 'COMPLETED' ? 'PENDING' : 'COMPLETED',
    });

    load();
  }

  async function deleteTask(taskId: string) {
    if (!confirm('Delete this task?')) return;

    await deleteLifecycleTask(lifecycleId, taskId);
    load();
  }

  if (loading) return <div className="p-6">Loading lifecycle...</div>;

  if (!data) return <div className="p-6">Lifecycle not found</div>;

  return (
    <div className="mx-auto w-full space-y-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <Link
            href="/checklist-settings/checklist-templates"
            className="flex items-center gap-2 text-sm text-muted-foreground"
          >
            <ArrowLeft size={16} />
            Back
          </Link>

          <h1 className="mt-2 text-2xl font-semibold">
            {data.user.name} — {data.type}
          </h1>

          <p className="text-sm text-muted-foreground">
            {data.completedTasks}/{data.totalTasks} tasks completed
          </p>
        </div>

        {data.canEdit && (
          <button
            onClick={() => setShowAddTask(true)}
            className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-primary-foreground"
          >
            <Plus size={16} />
            Add Task
          </button>
        )}
      </div>

      <div className="space-y-3">
        {data.tasks.map((task: any) => (
          <div
            key={task.id}
            className="flex items-start justify-between rounded-lg border p-4"
          >
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <span className="font-medium">{task.title}</span>
                <StatusBadge status={task.status} />
              </div>

              {task.description ? (
                <p className="text-sm text-muted-foreground">
                  {task.description}
                </p>
              ) : null}
            </div>

            <div className="flex gap-2">
              {task.canComplete && (
                <button
                  onClick={() => toggleStatus(task.id, task.status)}
                  className="rounded border px-3 py-1 text-xs"
                >
                  {task.status === 'COMPLETED' ? 'Mark Pending' : 'Complete'}
                </button>
              )}

              {task.canDelete && (
                <button
                  onClick={() => deleteTask(task.id)}
                  className="text-red-600"
                >
                  <Trash2 size={16} />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {showAddTask && (
        <AddLifecycleTaskModal
          lifecycleId={lifecycleId}
          onClose={() => setShowAddTask(false)}
          onSaved={load}
        />
      )}
    </div>
  );
}
