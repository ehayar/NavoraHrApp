'use client';

import { useMemo, useState } from 'react';
import { DownloadDataDropdown } from '@/components/reports/DownloadDataDropdown';

type Column = {
  header: string;
  accessor: string;
};

type Props = {
  columns: Column[];
  data: any[];
  showTitle?: boolean;
  showDownload?: boolean;
  showSearch?: boolean;
  showPagination?: boolean;
};

export default function ReportTable({
  columns,
  data,
  showTitle = true,
  showDownload = true,
  showSearch = true,
  showPagination = true,
}: Props) {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const filtered = useMemo(
    () =>
      data.filter((row) =>
        JSON.stringify(row).toLowerCase().includes(search.toLowerCase()),
      ),
    [data, search],
  );

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const pageRows = filtered.slice((page - 1) * pageSize, page * pageSize);

  return (
    <div className="w-full text-card-foreground">
      {(showTitle || showDownload) && (
        <div className="mb-4 flex items-center justify-between gap-3">
          {showTitle && (
            <h2 className="text-lg font-semibold text-foreground">
              Employee Data Reports
            </h2>
          )}
          {showDownload && (
            <DownloadDataDropdown onExcel={() => {}} onPdf={() => {}} />
          )}
        </div>
      )}

      {showSearch && (
        <div className="mb-4">
          <input
            type="text"
            placeholder="Search anything..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground outline-none ring-0 placeholder:text-muted-foreground"
          />
        </div>
      )}

      <div className="overflow-x-auto rounded-2xl border border-border">
        <table className="w-full border-collapse text-sm bg-card">
          <thead className="bg-muted/70">
            <tr className="border-b border-border">
              {columns.map((col) => (
                <th
                  key={col.accessor}
                  className="px-4 py-3 text-left font-medium text-muted-foreground"
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {pageRows.map((row, i) => (
              <tr key={i} className="border-b border-border/70 last:border-b-0">
                {columns.map((col) => (
                  <td key={col.accessor} className="px-4 py-3 text-foreground">
                    {row[col.accessor]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showPagination && (
        <div className="mt-4 flex items-center justify-between text-sm text-muted-foreground">
          <button
            disabled={page === 1}
            onClick={() => setPage((p) => p - 1)}
            className="rounded-lg border border-border px-3 py-1 hover:bg-accent disabled:opacity-50"
          >
            Prev
          </button>
          <span>
            Page {page} / {totalPages}
          </span>
          <button
            disabled={page === totalPages}
            onClick={() => setPage((p) => p + 1)}
            className="rounded-lg border border-border px-3 py-1 hover:bg-accent disabled:opacity-50"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
