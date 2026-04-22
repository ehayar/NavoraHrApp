'use client';

import { useMemo, useState } from 'react';

type TaskType = 'GENERAL' | 'DOCUMENT' | 'APPROVAL' | 'MEETING';
type UserRole =
  | 'SUPER_ADMIN'
  | 'ORG_ADMIN'
  | 'HR_ADMIN'
  | 'MANAGER'
  | 'EMPLOYEE';

type TaskUI = {
  templateTaskId: string;
  taskTemplateId: string;
  name: string;
  type: TaskType;
  description?: string | null;
  defaultDueDays?: number | null;
  assignedRoles?: UserRole[];
  mandatory?: boolean;
};

function getErrorMessage(e: any) {
  return (
    e?.message ||
    e?.response?.data?.message ||
    e?.response?.message ||
    'Failed to add task'
  );
}

function isDuplicateMsg(msg: string) {
  const s = msg.toLowerCase();
  return (
    s.includes('already exists') ||
    s.includes('already exist') ||
    s.includes('duplicate') ||
    s.includes('unique') ||
    (s.includes('task') && s.includes('name') && s.includes('exists'))
  );
}

export default function AddTaskModal({
  task,
  onClose,
  onSave,
}: {
  task: TaskUI;
  onClose: () => void;
  onSave: (templateTaskId: string, dto: any) => Promise<void>;
}) {
  const [name, setName] = useState(task.name ?? '');
  const [type, setType] = useState<TaskType>(task.type ?? 'GENERAL');
  const [description, setDescription] = useState(task.description ?? '');
  const [defaultDueDays, setDefaultDueDays] = useState<string>(
    task.defaultDueDays === null || task.defaultDueDays === undefined
      ? ''
      : String(task.defaultDueDays),
  );

  const allRoles: UserRole[] = useMemo(
    () => ['SUPER_ADMIN', 'ORG_ADMIN', 'HR_ADMIN', 'MANAGER', 'EMPLOYEE'],
    [],
  );

  const [assignedRoles, setAssignedRoles] = useState<UserRole[]>(
    Array.isArray(task.assignedRoles) ? task.assignedRoles : [],
  );

  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  function toggleRole(role: UserRole) {
    setErrorMsg(null);
    setAssignedRoles((prev) =>
      prev.includes(role) ? prev.filter((r) => r !== role) : [...prev, role],
    );
  }

  const dueDaysTrim = defaultDueDays.trim();
  const dueDaysNumber = dueDaysTrim === '' ? undefined : Number(dueDaysTrim);

  const rolesValid = assignedRoles.length > 0;
  const nameValid = name.trim().length > 0;

  const dueDaysValid =
    dueDaysNumber === undefined ||
    (Number.isFinite(dueDaysNumber) && dueDaysNumber >= 0);

  const canSave = nameValid && rolesValid && dueDaysValid && !saving;

  const handleSave = async () => {
    setErrorMsg(null);

    if (!rolesValid) {
      setErrorMsg('Please select at least one role.');
      return;
    }

    if (!nameValid) {
      setErrorMsg('Task name is required.');
      return;
    }

    if (!dueDaysValid) {
      setErrorMsg('Due days must be a valid number (0 or more).');
      return;
    }

    setSaving(true);
    try {
      await onSave(task.templateTaskId, {
        name: name.trim(),
        type,
        description: description.trim() || undefined,
        defaultDueDays: dueDaysNumber,
        assignedRoles,
      });
      onClose();
    } catch (e: any) {
      const msg = String(getErrorMessage(e));
      if (isDuplicateMsg(msg)) {
        setErrorMsg('A task with this name already exists in this checklist.');
      } else {
        setErrorMsg(msg);
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 backdrop-blur-sm sm:p-4">
      <div className="flex max-h-[90vh] w-full max-w-[640px] flex-col overflow-hidden rounded-3xl border border-border bg-background shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-border px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <div className="text-lg font-semibold text-foreground">
              Add Task
            </div>
            <div className="text-xs text-muted-foreground">
              Create a new task in this template
            </div>
          </div>

          <button
            type="button"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border bg-background text-sm text-muted-foreground transition hover:bg-accent hover:text-accent-foreground"
            onClick={onClose}
            disabled={saving}
            title="Close"
          >
            ×
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto bg-background p-5 sm:p-6">
          {errorMsg ? (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-200">
              {errorMsg}
            </div>
          ) : null}

          <div className="space-y-2">
            <label className="text-xs font-medium text-foreground">
              Task name
            </label>
            <input
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (errorMsg) setErrorMsg(null);
              }}
              placeholder="Task name"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-2">
              <label className="text-xs font-medium text-foreground">
                Task type
              </label>
              <select
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
                value={type}
                onChange={(e) => {
                  setType(e.target.value as TaskType);
                  if (errorMsg) setErrorMsg(null);
                }}
              >
                <option value="GENERAL">GENERAL</option>
                <option value="DOCUMENT">DOCUMENT</option>
                <option value="APPROVAL">APPROVAL</option>
                <option value="MEETING">MEETING</option>
              </select>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-medium text-foreground">
                Due date (days)
              </label>
              <input
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
                value={defaultDueDays}
                onChange={(e) => {
                  setDefaultDueDays(e.target.value);
                  if (errorMsg) setErrorMsg(null);
                }}
                placeholder="e.g. 3"
                inputMode="numeric"
              />
              {!dueDaysValid ? (
                <div className="text-xs text-red-600 dark:text-red-300">
                  Must be a number &gt;= 0
                </div>
              ) : null}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
              <label className="text-xs font-medium text-foreground">
                Assignee type <span className="text-red-500">*</span>
              </label>
              {!rolesValid ? (
                <span className="text-xs text-red-600 dark:text-red-300">
                  Select at least one role
                </span>
              ) : null}
            </div>

            <div
              className={[
                'rounded-xl border p-3',
                rolesValid
                  ? 'border-border bg-muted/30'
                  : 'border-red-200 bg-red-50 dark:border-red-500/30 dark:bg-red-500/10',
              ].join(' ')}
            >
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {allRoles.map((role) => (
                  <label
                    key={role}
                    className="flex items-center gap-2 rounded-md px-2 py-1 text-sm text-foreground"
                  >
                    <input
                      type="checkbox"
                      checked={assignedRoles.includes(role)}
                      onChange={() => toggleRole(role)}
                      disabled={saving}
                      className="h-4 w-4 shrink-0"
                    />
                    <span className="break-words text-foreground">{role}</span>
                  </label>
                ))}
              </div>

              <div className="mt-2 text-xs text-muted-foreground">
                Select at least one role allowed to be assigned for this task.
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-medium text-foreground">
              Description
            </label>
            <textarea
              className="min-h-[100px] w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
              value={description}
              onChange={(e) => {
                setDescription(e.target.value);
                if (errorMsg) setErrorMsg(null);
              }}
              placeholder="Task description..."
            />
          </div>
        </div>

        <div className="border-t border-border px-5 py-4 sm:px-6">
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              className="w-full rounded-lg border border-border bg-background px-4 py-2 text-sm text-foreground hover:bg-accent disabled:opacity-50 sm:w-auto"
              onClick={onClose}
              disabled={saving}
            >
              Cancel
            </button>

            <button
              type="button"
              className="w-full rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition hover:opacity-90 disabled:opacity-50 sm:w-auto"
              onClick={handleSave}
              disabled={!canSave}
              title={!rolesValid ? 'Select at least one role' : undefined}
            >
              {saving ? 'Adding...' : 'Add'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
