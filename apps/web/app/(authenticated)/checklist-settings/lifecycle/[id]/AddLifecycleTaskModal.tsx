'use client';

import { useState } from 'react';
import { lifecycleApi } from '@/lib/lifecycle.api';
import type { AddLifecycleTaskRequest } from '@repo/contracts';

type UserRole =
  | 'SUPER_ADMIN'
  | 'ORG_ADMIN'
  | 'HR_ADMIN'
  | 'MANAGER'
  | 'EMPLOYEE';

function getErrorMessage(e: any) {
  return (
    e?.message ||
    e?.response?.data?.message ||
    e?.response?.message ||
    'Failed to add task'
  );
}

export default function AddLifecycleTaskModal({
  lifecycleId,
  onClose,
  onSaved,
}: {
  lifecycleId: string;
  onClose: () => void;
  onSaved: () => Promise<void> | void;
}) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [assignedRole, setAssignedRole] = useState<UserRole>('EMPLOYEE');
  const [dueDate, setDueDate] = useState('');

  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const canSave = title.trim().length > 0 && !saving;

  async function handleSave() {
    setErrorMsg(null);

    if (!title.trim()) {
      setErrorMsg('Task title is required.');
      return;
    }

    const dto: AddLifecycleTaskRequest = {
      title: title.trim(),
      description: description.trim() || null,
      assignedRole,
      dueDate: dueDate ? new Date(dueDate).toISOString() : null,
    };

    setSaving(true);
    try {
      await lifecycleApi.addTask(lifecycleId, dto);
      await onSaved();
      onClose();
    } catch (e: any) {
      setErrorMsg(getErrorMessage(e));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-3 sm:p-4">
      <div className="flex max-h-[90vh] w-full max-w-[560px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-4 py-4 sm:px-5">
          <div className="min-w-0">
            <div className="text-lg font-semibold text-slate-900">
              Add Lifecycle Task
            </div>
            <div className="text-xs text-slate-500">
              The assignee will be selected automatically from the chosen role
            </div>
          </div>

          <button
            type="button"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-sm text-slate-600 hover:bg-slate-50 hover:text-slate-900"
            onClick={onClose}
            disabled={saving}
            title="Close"
          >
            ✕
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
          {errorMsg ? (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {errorMsg}
            </div>
          ) : null}

          <div className="space-y-2">
            <label className="text-xs font-medium text-slate-600">
              Task title
            </label>
            <input
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-indigo-300 focus:ring-2 focus:ring-indigo-100"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (errorMsg) setErrorMsg(null);
              }}
              placeholder="Prepare laptop"
              disabled={saving}
            />
          </div>

          <div className="space-y-2">
            <label className="text-xs font-medium text-slate-600">
              Assign by role
            </label>
            <select
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-indigo-300 focus:ring-2 focus:ring-indigo-100"
              value={assignedRole}
              onChange={(e) => {
                setAssignedRole(e.target.value as UserRole);
                if (errorMsg) setErrorMsg(null);
              }}
              disabled={saving}
            >
              <option value="EMPLOYEE">EMPLOYEE</option>
              <option value="MANAGER">MANAGER</option>
              <option value="HR_ADMIN">HR_ADMIN</option>
              <option value="ORG_ADMIN">ORG_ADMIN</option>
              <option value="SUPER_ADMIN">SUPER_ADMIN</option>
            </select>

            <div className="text-xs text-slate-500">
              The backend will assign the task automatically using the selected
              role.
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-medium text-slate-600">
              Due date
            </label>
            <input
              type="date"
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-indigo-300 focus:ring-2 focus:ring-indigo-100"
              value={dueDate}
              onChange={(e) => {
                setDueDate(e.target.value);
                if (errorMsg) setErrorMsg(null);
              }}
              disabled={saving}
            />
          </div>

          <div className="space-y-2">
            <label className="text-xs font-medium text-slate-600">
              Description
            </label>
            <textarea
              className="min-h-[100px] w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-indigo-300 focus:ring-2 focus:ring-indigo-100"
              value={description}
              onChange={(e) => {
                setDescription(e.target.value);
                if (errorMsg) setErrorMsg(null);
              }}
              placeholder="Optional task description..."
              disabled={saving}
            />
          </div>
        </div>

        <div className="border-t border-slate-200 px-4 py-4 sm:px-5">
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              className="w-full rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm hover:bg-slate-50 disabled:opacity-50 sm:w-auto"
              onClick={onClose}
              disabled={saving}
            >
              Cancel
            </button>

            <button
              type="button"
              className="w-full rounded-lg bg-indigo-600 px-4 py-2 text-sm text-white hover:bg-indigo-700 disabled:opacity-50 sm:w-auto"
              onClick={handleSave}
              disabled={!canSave}
            >
              {saving ? 'Adding...' : 'Add Task'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
