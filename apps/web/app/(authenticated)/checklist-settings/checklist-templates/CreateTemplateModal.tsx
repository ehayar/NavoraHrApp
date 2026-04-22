'use client';

import { useState } from 'react';
import type { ChecklistType } from '@repo/contracts';

type Props = {
  onClose: () => void;
  onSubmit: (data: {
    name: string;
    description?: string;
    type: ChecklistType;
  }) => Promise<void>;
};

function getErrorMessage(e: any) {
  return e?.message || e?.response?.message || 'Failed to create template';
}

export default function CreateTemplateModal({ onClose, onSubmit }: Props) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [type, setType] = useState<ChecklistType>('ONBOARDING');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canSubmit = name.trim().length > 0 && !loading;

  const handleSubmit = async () => {
    if (!canSubmit) return;

    setLoading(true);
    setError(null);

    try {
      await onSubmit({
        name: name.trim(),
        description: description.trim() || undefined,
        type,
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
      <div className="flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-3xl border border-border bg-background shadow-2xl">
        <div className="border-b border-border px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <div className="text-lg font-semibold text-foreground">
              Create Template
            </div>
            <div className="text-xs text-muted-foreground">
              Add a new onboarding/offboarding template
            </div>
          </div>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto bg-background p-5 sm:p-6">
          {error ? (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-200">
              {error}
            </div>
          ) : null}

          <div className="space-y-2">
            <label className="block text-xs font-medium text-foreground">
              Template name
            </label>
            <input
              className="w-full rounded-lg border border-border bg-background text-foreground placeholder:text-muted-foreground px-3 py-2 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
              placeholder="e.g. Engineering onboarding"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError(null);
              }}
            />
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-medium text-foreground">
              Type
            </label>
            <select
              className="w-full rounded-lg border border-border bg-background text-foreground placeholder:text-muted-foreground px-3 py-2 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
              value={type}
              onChange={(e) => setType(e.target.value as ChecklistType)}
            >
              <option value="ONBOARDING">Onboarding</option>
              <option value="OFFBOARDING">Offboarding</option>
            </select>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-medium text-foreground">
              Description (optional)
            </label>
            <textarea
              className="min-h-[110px] w-full rounded-lg border border-border bg-background text-foreground placeholder:text-muted-foreground px-3 py-2 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
              placeholder="What is this template for?"
              value={description}
              onChange={(e) => {
                setDescription(e.target.value);
                if (error) setError(null);
              }}
            />
          </div>
        </div>

        <div className="border-t border-border px-5 py-4 sm:px-6">
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              className="w-full rounded-lg border border-border bg-background text-foreground placeholder:text-muted-foreground px-4 py-2 text-sm hover:bg-accent disabled:opacity-50 sm:w-auto"
              onClick={onClose}
              disabled={loading}
            >
              Cancel
            </button>

            <button
              type="button"
              disabled={!canSubmit}
              className="w-full rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition hover:opacity-90 disabled:opacity-50 sm:w-auto"
              onClick={handleSubmit}
            >
              {loading ? 'Creating...' : 'Create'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
