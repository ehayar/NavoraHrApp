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
    'Failed to save task'
  );
}

function isDuplicateMsg(msg: string) {
  const s = msg.toLowerCase();
  return (
    s.includes('already exists') ||
    s.includes('already exist') ||
    s.includes('duplicate') ||
    s.includes('unique') ||
    (s.includes('name') && s.includes('exists'))
  );
}

export default function EditTaskModal({
  task,
  onClose,
  onSave,
}: {
  task: TaskUI;
  onClose: () => void;
  onSave: (templateTaskId: string, dto: any) => Promise<void>;
}) {
  const [name, setName] = useState(task.name);
  const [type, setType] = useState<TaskType>(task.type);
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
    task.assignedRoles ?? [],
  );
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const initial = useMemo(
    () => ({
      name: (task.name ?? '').trim(),
      type: task.type,
      description: (task.description ?? '').trim(),
      defaultDueDays: task.defaultDueDays ?? null,
      roles: (task.assignedRoles ?? []).slice().sort().join('|'),
    }),
    [task],
  );

  function toggleRole(role: UserRole) {
    setErrorMsg(null);
    setAssignedRoles((prev) =>
      prev.includes(role) ? prev.filter((r) => r !== role) : [...prev, role],
    );
  }

  const dueDaysTrim = defaultDueDays.trim();
  const dueDaysNumber = dueDaysTrim === '' ? undefined : Number(dueDaysTrim);

  const dueDaysValid =
    dueDaysNumber === undefined ||
    (Number.isFinite(dueDaysNumber) && dueDaysNumber >= 0);

  const rolesValid = assignedRoles.length > 0;
  const nameValid = name.trim().length > 0;

  const hasChanges = useMemo(() => {
    const nowName = name.trim();
    const nowDesc = description.trim();
    const nowRoles = assignedRoles.slice().sort().join('|');
    const nowDue =
      dueDaysTrim === ''
        ? null
        : Number.isFinite(dueDaysNumber!)
          ? dueDaysNumber!
          : null;

    return (
      nowName !== initial.name ||
      type !== initial.type ||
      nowDesc !== initial.description ||
      nowRoles !== initial.roles ||
      nowDue !== initial.defaultDueDays
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [name, type, description, assignedRoles, defaultDueDays]);

  const canSave =
    nameValid && rolesValid && dueDaysValid && hasChanges && !saving;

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

    if (!hasChanges) {
      onClose();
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-3 sm:p-4">
      <div className="flex max-h-[90vh] w-full max-w-[560px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-4 py-4 sm:px-5">
          <div className="min-w-0">
            <div className="text-lg font-semibold text-slate-900">
              Edit Task
            </div>
            <div className="text-xs text-slate-500">
              Update task template details
            </div>
          </div>

          <button
            type="button"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-sm text-slate-600 hover:bg-slate-50 hover:text-slate-900"
            onClick={onClose}
            disabled={saving}
            title="Close"
          >
            âœ•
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
              Task name
            </label>
            <input
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-indigo-300 focus:ring-2 focus:ring-indigo-100"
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
              <label className="text-xs font-medium text-slate-600">
                Task type
              </label>
              <select
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-indigo-300 focus:ring-2 focus:ring-indigo-100"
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
              <label className="text-xs font-medium text-slate-600">
                Due date (days)
              </label>
              <input
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-indigo-300 focus:ring-2 focus:ring-indigo-100"
                value={defaultDueDays}
                onChange={(e) => {
                  setDefaultDueDays(e.target.value);
                  if (errorMsg) setErrorMsg(null);
                }}
                placeholder="e.g. 3"
                inputMode="numeric"
              />
              {!dueDaysValid ? (
                <div className="text-xs text-red-600">
                  Must be a number â‰¥ 0
                </div>
              ) : null}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
              <label className="text-xs font-medium text-slate-600">
                Assignee type <span className="text-red-500">*</span>
              </label>
              {!rolesValid ? (
                <span className="text-xs text-red-600">
                  Select at least one
                </span>
              ) : null}
            </div>

            <div
              className={[
                'rounded-xl border p-3',
                rolesValid
                  ? 'border-slate-200 bg-slate-50'
                  : 'border-red-200 bg-red-50',
              ].join(' ')}
            >
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {allRoles.map((role) => (
                  <label
                    key={role}
                    className="flex items-center gap-2 text-sm text-slate-700"
                  >
                    <input
                      type="checkbox"
                      checked={assignedRoles.includes(role)}
                      onChange={() => toggleRole(role)}
                      disabled={saving}
                    />
                    <span className="break-words">{role}</span>
                  </label>
                ))}
              </div>

              <div className="mt-2 text-xs text-slate-500">
                Select roles allowed to be assigned for this task.
              </div>
            </div>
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
              placeholder="Task description..."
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
              title={
                !hasChanges
                  ? 'No changes to save'
                  : !rolesValid
                    ? 'Select at least one role'
                    : undefined
              }
            >
              {saving ? 'Saving...' : 'Save'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
