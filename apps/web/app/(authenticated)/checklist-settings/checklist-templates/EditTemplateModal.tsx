'use client';

import { useState } from 'react';
import type { ChecklistType } from '@repo/contracts';

type Props = {
  initial: {
    id: string;
    name: string;
    description?: string | null;
    type: ChecklistType;
    isActive: boolean;
  };
  onClose: () => void;
  onSubmit: (
    id: string,
    data: { name: string; description?: string; isActive: boolean },
  ) => Promise<void>;
};

function getErrorMessage(e: any) {
  return e?.message || e?.response?.message || 'Failed to update template';
}

export default function EditTemplateModal({
  initial,
  onClose,
  onSubmit,
}: Props) {
  const [name, setName] = useState(initial.name);
  const [description, setDescription] = useState(initial.description ?? '');
  const [isActive, setIsActive] = useState(initial.isActive);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canSubmit = name.trim().length > 0 && !loading;

  const handleSave = async () => {
    if (!canSubmit) return;

    setLoading(true);
    setError(null);

    try {
      await onSubmit(initial.id, {
        name: name.trim(),
        description: description.trim() || undefined,
        isActive,
      });
      onClose();
    } catch (e: any) {
      setError(getErrorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 sm:p-4 backdrop-blur-sm">
      <div className="flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-3xl border border-border bg-background shadow-2xl">
        <div className="border-b border-border px-4 py-4 sm:px-5">
          <div className="min-w-0">
            <div className="text-lg font-semibold text-foreground">
              Edit Template
            </div>
            <div className="text-xs text-muted-foreground">
              Update template details and availability
            </div>
          </div>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto bg-background p-4 sm:p-5">
          {error ? (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-200">
              {error}
            </div>
          ) : null}

          <div className="space-y-2">
            <label className="block text-xs font-medium text-muted-foreground">
              Template name
            </label>
            <input
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError(null);
              }}
              placeholder="Template name"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-medium text-muted-foreground">
              Description (optional)
            </label>
            <textarea
              className="min-h-[110px] w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
              value={description}
              onChange={(e) => {
                setDescription(e.target.value);
                if (error) setError(null);
              }}
              placeholder="Description"
            />
          </div>

          <div className="rounded-xl border border-border bg-muted/30 p-3">
            <label className="flex items-start gap-3 text-sm text-foreground">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="mt-0.5"
              />
              <span className="min-w-0">
                <span className="block font-medium text-foreground">
                  Active template
                </span>
                <span className="block text-xs text-muted-foreground">
                  Enable this template so it can be used in checklist
                  assignment.
                </span>
              </span>
            </label>
          </div>
        </div>

        <div className="border-t border-border px-4 py-4 sm:px-5">
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              className="w-full rounded-lg border border-border bg-background px-4 py-2 text-sm text-foreground hover:bg-accent disabled:opacity-50 sm:w-auto"
              onClick={onClose}
              disabled={loading}
              type="button"
            >
              Cancel
            </button>

            <button
              disabled={!canSubmit}
              className="w-full rounded-lg bg-primary px-4 py-2 text-sm text-primary-foreground hover:opacity-90 disabled:opacity-50 sm:w-auto"
              onClick={handleSave}
              type="button"
            >
              {loading ? 'Saving...' : 'Save'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
