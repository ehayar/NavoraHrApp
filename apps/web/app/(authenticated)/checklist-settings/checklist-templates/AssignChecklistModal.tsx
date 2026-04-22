'use client';

import { useEffect, useMemo, useState } from 'react';
import { X } from 'lucide-react';
import { checklistSettingsApi } from '../../../../lib/checklist-settings.api';
import { lifecycleApi } from '../../../../lib/lifecycle.api';

type ChecklistType = 'ONBOARDING' | 'OFFBOARDING';

type TemplateRow = {
  id: string;
  name: string;
  description?: string | null;
  isActive?: boolean;
};

export default function AssignChecklistModal({
  employeeId,
  type,
  onClose,
  onDone,
}: {
  employeeId: string;
  type: ChecklistType;
  onClose: () => void;
  onDone: () => void;
}) {
  const [search, setSearch] = useState('');
  const [templateId, setTemplateId] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);
  const [templates, setTemplates] = useState<TemplateRow[]>([]);
  const [error, setError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const s = search.trim().toLowerCase();
    if (!s) return templates;
    return templates.filter((t) => (t.name ?? '').toLowerCase().includes(s));
  }, [templates, search]);

  useEffect(() => {
    let mounted = true;

    async function load() {
      setError(null);
      setTemplateId('');

      try {
        const res = await checklistSettingsApi.listTemplates({
          type,
          isActive: true,
          page: 1,
          limit: 50,
        });

        const rows: TemplateRow[] = Array.isArray(res?.data) ? res.data : [];

        if (!mounted) return;
        setTemplates(rows);
      } catch (e: any) {
        if (!mounted) return;
        setTemplates([]);
        setError(e?.message ?? 'Failed to load templates');
      }
    }

    load();

    return () => {
      mounted = false;
    };
  }, [type]);

  async function submit() {
    if (!templateId) return;

    setIsLoading(true);
    setError(null);

    try {
      await lifecycleApi.start({
        employeeId,
        checklistTemplateId: templateId,
        type,
      });

      onDone();
    } catch (e: any) {
      setError(e?.message ?? 'Failed to assign checklist');
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-3 sm:p-4">
      <div className="flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-4 py-4 sm:px-5">
          <div className="min-w-0">
            <div className="text-lg font-semibold">Assign {type} Checklist</div>
            <div className="text-xs text-slate-600">
              Pick an active checklist template to start lifecycle
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white hover:bg-slate-50"
            title="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
          {error ? (
            <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              {error}
            </div>
          ) : null}

          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search templates..."
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-indigo-300 focus:ring-2 focus:ring-indigo-100"
          />

          <div className="overflow-hidden rounded-xl border border-slate-200">
            <div className="max-h-72 divide-y overflow-y-auto">
              {filtered.length === 0 ? (
                <div className="p-4 text-sm text-slate-600">
                  No templates found.
                </div>
              ) : (
                filtered.map((t) => (
                  <label
                    key={t.id}
                    className="flex cursor-pointer items-start gap-3 p-3 hover:bg-slate-50 sm:p-4"
                  >
                    <input
                      type="radio"
                      name="template"
                      className="mt-1 shrink-0"
                      checked={templateId === t.id}
                      onChange={() => setTemplateId(t.id)}
                    />

                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-medium text-slate-900">
                        {t.name}
                      </div>
                      <div className="mt-1 wrap-break-word text-xs text-slate-600">
                        {t.description ?? 'â€”'}
                      </div>
                    </div>
                  </label>
                ))
              )}
            </div>
          </div>

          {type === 'ONBOARDING' ? (
            <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
              An onboarding checklist can only be assigned once. After that, add
              extra tasks inside the existing checklist instead of assigning a
              new one.
            </div>
          ) : null}
        </div>

        <div className="border-t border-slate-200 px-4 py-4 sm:px-5">
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              className="w-full rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm hover:bg-slate-50 disabled:opacity-50 sm:w-auto"
              disabled={isLoading}
            >
              Cancel
            </button>

            <button
              type="button"
              onClick={submit}
              disabled={!templateId || isLoading}
              className="w-full rounded-lg bg-indigo-600 px-4 py-2 text-sm text-white hover:bg-indigo-700 disabled:opacity-50 sm:w-auto"
            >
              {isLoading ? 'Assigning...' : 'Assign'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
