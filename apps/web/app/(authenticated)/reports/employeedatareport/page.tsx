'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import useSWR from 'swr';

import {
  ReportHeader,
  ReportSectionBody,
  ReportSectionCard,
} from '@/components/reports/ReportPageShell';
import { DownloadDataDropdown } from '@/components/reports/DownloadDataDropdown';
import {
  DonutChart,
  Legend,
  type DonutDatum,
} from '@/components/reports/ReportCharts';
import { exportElementToPdf, exportToExcelXml } from '@/lib/report-export';
import { reportsApi } from '@/lib/reports.api';
import type { EmployeeDataReportResponse } from '@repo/contracts';

function fmtDate(d: string | Date | null | undefined) {
  if (!d) return '—';
  const date = new Date(d);
  if (Number.isNaN(date.getTime())) return '—';

  return date.toLocaleDateString('en-GB', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function getInitials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

function PaginationFooter(props: {
  page: number;
  totalPages: number;
  onPrev: () => void;
  onNext: () => void;
  rightText?: string;
}) {
  const { page, totalPages, onPrev, onNext, rightText } = props;

  return (
    <div className="flex flex-col gap-3 border-t border-slate-200 bg-white px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onPrev}
            disabled={page <= 1}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm disabled:opacity-50"
          >
            Prev
          </button>

          <button
            type="button"
            onClick={onNext}
            disabled={page >= totalPages}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm disabled:opacity-50"
          >
            Next
          </button>
        </div>

        <div className="text-sm text-slate-600">
          Page <span className="font-medium text-slate-900">{page}</span> of{' '}
          <span className="font-medium text-slate-900">{totalPages}</span>
        </div>
      </div>

      {rightText ? (
        <div className="text-sm text-slate-600">{rightText}</div>
      ) : null}
    </div>
  );
}

function StatusPill({ status }: { status?: string | null }) {
  const tone =
    status === 'ACTIVE'
      ? 'bg-slate-100 text-slate-700'
      : status === 'ONBOARDING'
        ? 'bg-blue-50 text-blue-700'
        : status === 'OFFBOARDED'
          ? 'bg-cyan-50 text-cyan-700'
          : 'bg-slate-50 text-slate-600';

  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-medium ${tone}`}
    >
      {status ?? '—'}
    </span>
  );
}

function TagCloudPanel({
  title,
  subtitle,
  items,
  accent,
  loading,
}: {
  title: string;
  subtitle: string;
  items: Array<{ label: string; value: number }>;
  accent: 'slate' | 'blue' | 'cyan';
  loading?: boolean;
}) {
  const accentClasses =
    accent === 'blue'
      ? 'bg-blue-50 text-blue-700 border-blue-100'
      : accent === 'cyan'
        ? 'bg-sky-50 text-sky-700 border-sky-100'
        : 'bg-slate-50 text-slate-700 border-slate-200';

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-6">
      <div className="text-sm font-medium text-slate-900">{title}</div>
      <div className="mt-1 text-xs text-slate-500">{subtitle}</div>

      <div className="mt-5 flex flex-wrap gap-3">
        {loading ? (
          <div className="text-sm text-slate-500">Loading...</div>
        ) : items.length ? (
          items.map((item) => (
            <div
              key={item.label}
              className={`inline-flex max-w-full items-center gap-2 rounded-full border px-4 py-2 ${accentClasses}`}
              title={`${item.label}: ${item.value}`}
            >
              <span className="max-w-48 truncate text-sm font-medium sm:max-w-56">
                {item.label}
              </span>
              <span className="rounded-full bg-white/80 px-2 py-0.5 text-xs font-semibold">
                {item.value}
              </span>
            </div>
          ))
        ) : (
          <div className="text-sm text-slate-500">No data.</div>
        )}
      </div>
    </div>
  );
}

function RecentJoinersPanel({
  rows,
  loading,
  disableImages = false,
}: {
  rows: Array<{
    name: string;
    department?: string | null;
    status?: string | null;
    joinDate?: string | Date | null;
    picture?: string | null;
  }>;
  loading?: boolean;
  disableImages?: boolean;
}) {
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  const recent = useMemo(() => {
    return [...rows]
      .filter((r) => r.joinDate)
      .sort((a, b) => {
        const ad = new Date(a.joinDate as string | Date).getTime();
        const bd = new Date(b.joinDate as string | Date).getTime();
        return bd - ad;
      })
      .slice(0, 5);
  }, [rows]);

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-6">
      <div className="text-sm font-medium text-slate-900">Recent Joiners</div>
      <div className="mt-1 text-xs text-slate-500">
        Latest join dates in the current search result.
      </div>

      <div className="mt-5 space-y-3">
        {loading ? (
          <div className="text-sm text-slate-500">Loading...</div>
        ) : recent.length ? (
          recent.map((row) => {
            const initials = getInitials(row.name);
            const imageKey = `${row.name}-${String(row.joinDate)}`;
            const showImage =
              !disableImages && !!row.picture && !brokenImages[imageKey];

            return (
              <div
                key={`${row.name}-${String(row.joinDate)}`}
                className="rounded-xl border border-slate-100 bg-slate-50/40 p-4"
              >
                <div className="flex min-w-0 items-start gap-3">
                  {showImage ? (
                    <img
                      src={row.picture!}
                      alt={row.name}
                      className="h-10 w-10 shrink-0 rounded-full object-cover"
                      onError={() =>
                        setBrokenImages((prev) => ({
                          ...prev,
                          [imageKey]: true,
                        }))
                      }
                    />
                  ) : (
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-200 text-xs font-semibold text-slate-700">
                      {initials || '—'}
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <div className="break-words text-sm font-medium text-slate-900">
                      {row.name}
                    </div>
                    <div className="mt-1 break-words text-xs text-slate-500">
                      {row.department ?? 'Unassigned'} • {row.status ?? '—'}
                    </div>
                    <div className="mt-2 text-xs text-slate-600 sm:hidden">
                      {fmtDate(row.joinDate)}
                    </div>
                  </div>

                  <div className="hidden shrink-0 text-sm text-slate-600 sm:block">
                    {fmtDate(row.joinDate)}
                  </div>
                </div>
              </div>
            );
          })
        ) : (
          <div className="text-sm text-slate-500">No recent joiners.</div>
        )}
      </div>
    </div>
  );
}

export default function EmployeeDataReportPage() {
  const reportRef = useRef<HTMLDivElement | null>(null);
  const [isExportingPdf, setIsExportingPdf] = useState(false);

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<
    '' | 'ACTIVE' | 'ONBOARDING' | 'OFFBOARDED'
  >('');
  const [page, setPage] = useState(1);

  const tableQuery = useMemo(
    () => ({
      search: search || undefined,
      status: status || undefined,
      page,
      limit: 10,
      sortBy: 'name' as const,
      sortOrder: 'asc' as const,
    }),
    [search, status, page],
  );

  const {
    data: tableData,
    isLoading: tableLoading,
    error: tableError,
  } = useSWR<EmployeeDataReportResponse>(
    ['reports.employeedata.table', tableQuery],
    () => reportsApi.employeedatareport(tableQuery),
  );

  const [summaryRows, setSummaryRows] = useState<
    EmployeeDataReportResponse['data']
  >([]);
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [summaryError, setSummaryError] = useState<unknown>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadSummaryRows() {
      setSummaryLoading(true);
      setSummaryError(null);

      try {
        const firstPage = await reportsApi.employeedatareport({
          search: search || undefined,
          page: 1,
          limit: 200,
          sortBy: 'name',
          sortOrder: 'asc',
        });

        if (cancelled) return;

        const totalPages = Math.max(firstPage.totalPages ?? 1, 1);

        if (totalPages <= 1) {
          setSummaryRows(firstPage.data ?? []);
          return;
        }

        const restPages = await Promise.all(
          Array.from({ length: totalPages - 1 }, (_, index) =>
            reportsApi.employeedatareport({
              search: search || undefined,
              page: index + 2,
              limit: 200,
              sortBy: 'name',
              sortOrder: 'asc',
            }),
          ),
        );

        if (cancelled) return;

        const merged = [
          ...(firstPage.data ?? []),
          ...restPages.flatMap((pageResult) => pageResult.data ?? []),
        ];

        setSummaryRows(merged);
      } catch (err) {
        if (!cancelled) {
          setSummaryRows([]);
          setSummaryError(err);
        }
      } finally {
        if (!cancelled) {
          setSummaryLoading(false);
        }
      }
    }

    loadSummaryRows();

    return () => {
      cancelled = true;
    };
  }, [search]);

  const tableRows = tableData?.data ?? [];
  const total = tableData?.total ?? 0;
  const totalPages = tableData?.totalPages ?? 1;

  useEffect(() => {
    setPage((p) => Math.min(p, totalPages));
  }, [totalPages]);

  const employeeTypeCounts = useMemo(() => {
    const counts = new Map<string, number>();

    summaryRows.forEach((r) => {
      const key = r.employeeType ?? 'Unspecified';
      counts.set(key, (counts.get(key) ?? 0) + 1);
    });

    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
  }, [summaryRows]);

  const donutPalette = [
    '#475569',
    '#2563EB',
    '#0891B2',
    '#4F46E5',
    '#0F766E',
    '#64748B',
  ] as const;

  const employeeTypeDonut = useMemo<DonutDatum[]>(() => {
    return employeeTypeCounts.map(([label, value], index) => ({
      label,
      value,
      color: donutPalette[index % donutPalette.length] ?? '#475569',
    }));
  }, [employeeTypeCounts]);

  const employeeTypeLegend = useMemo(() => {
    return employeeTypeDonut.map((item) => ({
      label: item.label,
      color: item.color,
      value: String(item.value),
    }));
  }, [employeeTypeDonut]);

  const departmentItems = useMemo(() => {
    const counts = new Map<string, number>();

    summaryRows.forEach((r) => {
      const key = r.department ?? 'Unassigned';
      counts.set(key, (counts.get(key) ?? 0) + 1);
    });

    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([label, value]) => ({ label, value }));
  }, [summaryRows]);

  const branchItems = useMemo(() => {
    const counts = new Map<string, number>();

    summaryRows.forEach((r) => {
      const key = r.branch ?? 'Unassigned';
      counts.set(key, (counts.get(key) ?? 0) + 1);
    });

    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([label, value]) => ({ label, value }));
  }, [summaryRows]);

  const recentJoinersRows = useMemo(() => {
    return [...summaryRows]
      .filter((r) => r.joinDate)
      .sort((a, b) => {
        const ad = new Date(a.joinDate as string | Date).getTime();
        const bd = new Date(b.joinDate as string | Date).getTime();
        return bd - ad;
      })
      .slice(0, 5);
  }, [summaryRows]);

  const exportRows = useMemo(() => {
    return summaryRows.map((r) => [
      r.name,
      r.employeeId,
      r.email,
      r.department ?? '',
      r.branch ?? '',
      r.jobTitle ?? '',
      r.employeeType ?? '',
      r.status ?? '',
      fmtDate(r.joinDate),
    ]);
  }, [summaryRows]);

  const onExcel = () => {
    exportToExcelXml({
      filename: 'employee-data-report.xls',
      sheetName: 'Employee Data',
      columns: ['Section', 'Label', 'Value'],
      rows: [
        ...employeeTypeCounts.map(([label, value]) => [
          'Employees by Type',
          label,
          String(value),
        ]),

        ...recentJoinersRows.map((row) => [
          'Recent Joiners',
          row.name,
          `${row.department ?? 'Unassigned'} | ${row.status ?? '—'} | ${fmtDate(row.joinDate)}`,
        ]),

        ...departmentItems.map((item) => [
          'Departments',
          item.label,
          String(item.value),
        ]),

        ...branchItems.map((item) => [
          'Branches',
          item.label,
          String(item.value),
        ]),

        ...summaryRows.map((r) => [
          'Employees',
          r.name,
          [
            r.employeeId,
            r.email,
            r.department ?? '',
            r.branch ?? '',
            r.jobTitle ?? '',
            r.employeeType ?? '',
            r.status ?? '',
            fmtDate(r.joinDate),
          ].join(' | '),
        ]),
      ],
    });
  };

  const onPdf = async () => {
    if (!reportRef.current) return;

    try {
      setIsExportingPdf(true);
      await new Promise((resolve) =>
        requestAnimationFrame(() => resolve(null)),
      );
      await new Promise((resolve) => setTimeout(resolve, 120));

      await exportElementToPdf({
        element: reportRef.current,
        filename: 'employee-data-report.pdf',
        orientation: 'portrait',
        backgroundColor: '#ffffff',
      });
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'Failed to export PDF.';
      console.error('PDF export failed:', message, error);
      alert(message);
    } finally {
      setIsExportingPdf(false);
    }
  };

  const showingText =
    total === 0
      ? 'Showing 0 entries'
      : `Showing ${(page - 1) * 10 + 1} to ${Math.min(page * 10, total)} of ${total} entries`;

  const pdfTableRows = summaryRows;

  return (
    <div className="w-full max-w-none space-y-6 px-4 py-4 sm:px-6 sm:py-6">
      <ReportHeader
        title="Employee Data Report"
        breadcrumbs={['Reports', 'Employee Data']}
        action={
          <DownloadDataDropdown
            onExcel={onExcel}
            onPdf={onPdf}
            disabled={tableLoading || !tableData}
          />
        }
      />

      <div ref={reportRef} className="rounded-2xl bg-white text-slate-900">
        <ReportSectionCard>
          <ReportSectionBody>
            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
              <input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search employee..."
                className="w-full min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-slate-200"
              />

              <select
                value={status}
                onChange={(e) => {
                  setStatus(
                    (e.target.value || '') as
                      | ''
                      | 'ACTIVE'
                      | 'ONBOARDING'
                      | 'OFFBOARDED',
                  );
                  setPage(1);
                }}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm sm:w-48"
              >
                <option value="">All Statuses</option>
                <option value="ACTIVE">Active</option>
                <option value="ONBOARDING">Onboarding</option>
                <option value="OFFBOARDED">Offboarded</option>
              </select>

              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setStatus('');
                  setPage(1);
                }}
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm sm:w-auto"
              >
                Reset
              </button>
            </div>

            {tableError || summaryError ? (
              <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                Failed to load employee data report.
              </div>
            ) : null}

            <div className="mt-6 grid w-full grid-cols-1 gap-6 xl:grid-cols-2">
              <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-6">
                <div className="text-sm font-medium text-slate-900">
                  Employees by Type
                </div>
                <div className="mt-1 text-xs text-slate-500">
                  Composition for the current search result.
                </div>

                <div className="mt-6 overflow-x-auto">
                  <div className="grid min-w-[640px] gap-6 xl:grid-cols-[280px_1fr] xl:items-center">
                    <div className="flex items-center justify-center">
                      <DonutChart
                        data={employeeTypeDonut}
                        size={240}
                        strokeWidth={24}
                      />
                    </div>

                    <div className="rounded-2xl bg-slate-50 p-4">
                      {summaryLoading ? (
                        <div className="text-sm text-slate-500">Loading...</div>
                      ) : (
                        <Legend items={employeeTypeLegend} />
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <RecentJoinersPanel
                rows={summaryRows}
                loading={summaryLoading}
                disableImages={isExportingPdf}
              />
            </div>

            <div className="mt-6 grid w-full grid-cols-1 gap-6 xl:grid-cols-2">
              <TagCloudPanel
                title="Departments"
                subtitle="Composition for the current search result."
                items={departmentItems}
                accent="slate"
                loading={summaryLoading}
              />

              <TagCloudPanel
                title="Branches"
                subtitle="Composition for the current search result."
                items={branchItems}
                accent="cyan"
                loading={summaryLoading}
              />
            </div>

            <div
              className={[
                'mt-6 overflow-hidden rounded-xl border border-slate-200 bg-white',
                isExportingPdf ? 'overflow-visible' : '',
              ].join(' ')}
            >
              {isExportingPdf ? (
                <div className="overflow-visible p-4">
                  <table className="w-full border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-left">
                        <th className="px-2 py-2 font-semibold text-slate-700">
                          Employee Name
                        </th>
                        <th className="px-2 py-2 font-semibold text-slate-700">
                          Employee ID
                        </th>
                        <th className="px-2 py-2 font-semibold text-slate-700">
                          Email
                        </th>
                        <th className="px-2 py-2 font-semibold text-slate-700">
                          Department
                        </th>
                        <th className="px-2 py-2 font-semibold text-slate-700">
                          Branch
                        </th>
                        <th className="px-2 py-2 font-semibold text-slate-700">
                          Job Title
                        </th>
                        <th className="px-2 py-2 font-semibold text-slate-700">
                          Employee Type
                        </th>
                        <th className="px-2 py-2 font-semibold text-slate-700">
                          Status
                        </th>
                        <th className="px-2 py-2 font-semibold text-slate-700">
                          Join Date
                        </th>
                      </tr>
                    </thead>

                    <tbody>
                      {pdfTableRows.length ? (
                        pdfTableRows.map((r) => (
                          <tr
                            key={r.employeeId}
                            className="border-b border-slate-200"
                          >
                            <td className="px-2 py-2 text-slate-900">
                              {r.name}
                            </td>
                            <td className="px-2 py-2 text-slate-700">
                              {r.employeeId.slice(0, 8)}
                            </td>
                            <td className="px-2 py-2 text-slate-700 break-all">
                              {r.email}
                            </td>
                            <td className="px-2 py-2 text-slate-700">
                              {r.department ?? '—'}
                            </td>
                            <td className="px-2 py-2 text-slate-700">
                              {r.branch ?? '—'}
                            </td>
                            <td className="px-2 py-2 text-slate-700">
                              {r.jobTitle ?? '—'}
                            </td>
                            <td className="px-2 py-2 text-slate-700">
                              {r.employeeType ?? '—'}
                            </td>
                            <td className="px-2 py-2">
                              <StatusPill status={r.status} />
                            </td>
                            <td className="px-2 py-2 text-slate-700">
                              {fmtDate(r.joinDate)}
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td
                            colSpan={9}
                            className="px-4 py-6 text-center text-slate-500"
                          >
                            No results.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              ) : (
                <>
                  <div className="hidden overflow-x-auto xl:block">
                    <table className="min-w-[1100px] w-full text-sm">
                      <thead className="text-slate-500">
                        <tr className="border-b border-slate-200">
                          <th className="px-4 py-3 text-left font-medium">
                            Employee Name
                          </th>
                          <th className="px-4 py-3 text-left font-medium">
                            Employee ID
                          </th>
                          <th className="px-4 py-3 text-left font-medium">
                            Email
                          </th>
                          <th className="px-4 py-3 text-left font-medium">
                            Department
                          </th>
                          <th className="px-4 py-3 text-left font-medium">
                            Branch
                          </th>
                          <th className="px-4 py-3 text-left font-medium">
                            Job Title
                          </th>
                          <th className="px-4 py-3 text-left font-medium">
                            Employee Type
                          </th>
                          <th className="px-4 py-3 text-left font-medium">
                            Status
                          </th>
                          <th className="px-4 py-3 text-left font-medium">
                            Join Date
                          </th>
                        </tr>
                      </thead>

                      <tbody>
                        {tableLoading ? (
                          <tr>
                            <td
                              colSpan={9}
                              className="px-4 py-6 text-center text-slate-500"
                            >
                              Loading...
                            </td>
                          </tr>
                        ) : tableRows.length ? (
                          tableRows.map((r) => (
                            <tr
                              key={r.employeeId}
                              className="border-b border-slate-200 last:border-b-0"
                            >
                              <td className="px-4 py-3 break-words">
                                {r.name}
                              </td>
                              <td className="px-4 py-3">
                                {r.employeeId.slice(0, 8)}
                              </td>
                              <td className="px-4 py-3 break-all">{r.email}</td>
                              <td className="px-4 py-3 break-words">
                                {r.department ?? '—'}
                              </td>
                              <td className="px-4 py-3 break-words">
                                {r.branch ?? '—'}
                              </td>
                              <td className="px-4 py-3 break-words">
                                {r.jobTitle ?? '—'}
                              </td>
                              <td className="px-4 py-3">
                                {r.employeeType ?? '—'}
                              </td>
                              <td className="px-4 py-3">
                                <StatusPill status={r.status} />
                              </td>
                              <td className="px-4 py-3">
                                {fmtDate(r.joinDate)}
                              </td>
                            </tr>
                          ))
                        ) : (
                          <tr>
                            <td
                              colSpan={9}
                              className="px-4 py-6 text-center text-slate-500"
                            >
                              No results.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>

                  <div className="space-y-3 p-4 xl:hidden">
                    {tableLoading ? (
                      <div className="py-6 text-center text-slate-500">
                        Loading...
                      </div>
                    ) : tableRows.length ? (
                      tableRows.map((r) => (
                        <div
                          key={r.employeeId}
                          className="rounded-xl border border-slate-200 bg-white p-4"
                        >
                          <div className="flex flex-col gap-3">
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0">
                                <div className="break-words text-sm font-semibold text-slate-900">
                                  {r.name}
                                </div>
                                <div className="mt-1 break-all text-xs text-slate-500">
                                  {r.email}
                                </div>
                              </div>
                              <StatusPill status={r.status} />
                            </div>

                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                              <div>
                                <div className="text-xs text-slate-500">
                                  Employee ID
                                </div>
                                <div className="text-sm text-slate-900">
                                  {r.employeeId.slice(0, 8)}
                                </div>
                              </div>

                              <div>
                                <div className="text-xs text-slate-500">
                                  Join Date
                                </div>
                                <div className="text-sm text-slate-900">
                                  {fmtDate(r.joinDate)}
                                </div>
                              </div>

                              <div>
                                <div className="text-xs text-slate-500">
                                  Department
                                </div>
                                <div className="break-words text-sm text-slate-900">
                                  {r.department ?? '—'}
                                </div>
                              </div>

                              <div>
                                <div className="text-xs text-slate-500">
                                  Branch
                                </div>
                                <div className="break-words text-sm text-slate-900">
                                  {r.branch ?? '—'}
                                </div>
                              </div>

                              <div>
                                <div className="text-xs text-slate-500">
                                  Job Title
                                </div>
                                <div className="break-words text-sm text-slate-900">
                                  {r.jobTitle ?? '—'}
                                </div>
                              </div>

                              <div>
                                <div className="text-xs text-slate-500">
                                  Employee Type
                                </div>
                                <div className="text-sm text-slate-900">
                                  {r.employeeType ?? '—'}
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="py-6 text-center text-slate-500">
                        No results.
                      </div>
                    )}
                  </div>

                  <PaginationFooter
                    page={page}
                    totalPages={totalPages}
                    onPrev={() => setPage((p) => Math.max(1, p - 1))}
                    onNext={() => setPage((p) => Math.min(totalPages, p + 1))}
                    rightText={showingText}
                  />
                </>
              )}
            </div>
          </ReportSectionBody>
        </ReportSectionCard>
      </div>
    </div>
  );
}
