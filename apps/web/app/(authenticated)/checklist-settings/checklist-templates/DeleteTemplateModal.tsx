'use client';

import { useState } from 'react';

type Props = {
  templateName: string;
  onClose: () => void;
  onConfirm: () => Promise<void>;
};

export default function DeleteTemplateModal({
  templateName,
  onClose,
  onConfirm,
}: Props) {
  const [loading, setLoading] = useState(false);

  const handleDelete = async () => {
    setLoading(true);
    try {
      await onConfirm();
      onClose();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-3 backdrop-blur-sm sm:p-4">
      <div className="flex w-full max-w-md flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-950">
        <div className="border-b border-slate-200 px-4 py-4 sm:px-5 dark:border-slate-800">
          <div className="text-lg font-semibold text-red-600 dark:text-red-400">
            Delete Template
          </div>
          <div className="text-xs text-slate-600 dark:text-slate-400">
            This action cannot be undone
          </div>
        </div>

        <div className="space-y-4 p-4 sm:p-5">
          <div className="rounded-xl border border-red-200 bg-red-50 p-3 dark:border-red-500/25 dark:bg-red-500/10">
            <p className="break-words text-sm text-slate-700 dark:text-slate-200">
              Are you sure you want to delete{' '}
              <span className="font-semibold text-slate-900 dark:text-white">
                {templateName}
              </span>
              ?
            </p>
          </div>

          <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
            <button
              className="w-full rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 sm:w-auto dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
              onClick={onClose}
              disabled={loading}
              type="button"
            >
              Cancel
            </button>

            <button
              className="w-full rounded-lg bg-red-600 px-4 py-2 text-sm text-white transition hover:bg-red-700 disabled:opacity-50 sm:w-auto dark:bg-red-500 dark:hover:bg-red-400"
              onClick={handleDelete}
              disabled={loading}
              type="button"
            >
              {loading ? 'Deleting...' : 'Delete'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
