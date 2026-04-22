'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import useSWR from 'swr';

import {
  ReportHeader,
  ReportSectionCard,
  ReportSectionBody,
} from '@/components/reports/ReportPageShell';

import { BarChart, type BarDatum } from '@/components/reports/ReportCharts';
import ReportTable from '@/components/reports/ReportTable';
import { DownloadDataDropdown } from '@/components/reports/DownloadDataDropdown';

import { reportsApi } from '@/lib/reports.api';
import { exportElementToPdf, exportToExcelXml } from '@/lib/report-export';

import type { OffboardingReportResponse } from '@repo/contracts';

function formatDate(date?: string | Date | null) {
  if (!date) return '—';

  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return '—';

  return d.toLocaleDateString('en-GB', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function pct(n: number | null | undefined) {
  if (!Number.isFinite(n ?? NaN)) return '—';
  return `${Math.round((n ?? 0) * 100)}%`;
}

function formatStatus(status?: string | null) {
  if (!status) return '—';
  return status
    .toLowerCase()
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

function avgCompletionDaysFromRows(
  rows: Array<{
    status?: string | null;
    startedAt?: string | Date | null;
    completedAt?: string | Date | null;
  }>,
) {
  const completedRows = rows.filter((row) => {
    if (row.status !== 'COMPLETED') return false;
    if (!row.startedAt || !row.completedAt) return false;

    const started = new Date(row.startedAt).getTime();
    const completed = new Date(row.completedAt).getTime();

    return (
      Number.isFinite(started) &&
      Number.isFinite(completed) &&
      completed >= started
    );
  });

  if (completedRows.length === 0) return 0;

  const avg =
    completedRows.reduce((sum, row) => {
      const started = new Date(row.startedAt as string | Date).getTime();
      const completed = new Date(row.completedAt as string | Date).getTime();
      return sum + (completed - started) / (1000 * 60 * 60 * 24);
    }, 0) / completedRows.length;

  return Number(avg.toFixed(1));
}

function Stat({ title, value }: { title: string; value: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <div className="text-xs text-muted-foreground">{title}</div>
      <div className="mt-2 text-2xl font-semibold text-slate-900">
        {value ?? '—'}
      </div>
    </div>
  );
}

function getHorizontalChartHeight(count: number) {
  return Math.max(280, count * 52);
}

export default function OffboardingReportPage() {
  const reportRef = useRef<HTMLDivElement | null>(null);
  const [isExportingPdf, setIsExportingPdf] = useState(false);

  const [filters, setFilters] = useState<{
    from?: string;
    to?: string;
    search?: string;
  }>({
    search: '',
  });

  const { data } = useSWR<OffboardingReportResponse>(
    ['reports.offboarding', filters],
    () => reportsApi.offboarding(filters),
  );

  const rawRows = data?.recent ?? [];

  const filteredRawRows = useMemo(() => {
    const q = (filters.search ?? '').trim().toLowerCase();
    if (!q) return rawRows;

    return rawRows.filter((r) => {
      return (
        (r.employeeName ?? '').toLowerCase().includes(q) ||
        (r.employeeId ?? '').toLowerCase().includes(q) ||
        (r.department ?? '').toLowerCase().includes(q) ||
        (r.status ?? '').toLowerCase().includes(q)
      );
    });
  }, [rawRows, filters.search]);

  const computedAvgCompletionDays = useMemo(() => {
    return avgCompletionDaysFromRows(filteredRawRows);
  }, [filteredRawRows]);

  const completedCount = filteredRawRows.filter(
    (r) => r.status === 'COMPLETED',
  ).length;
  const startedCount = filteredRawRows.length;

  const totals = {
    started: startedCount,
    completed: completedCount,
    completionRate: startedCount > 0 ? completedCount / startedCount : 0,
    avgCompletionDays: computedAvgCompletionDays,
  };

  const blockers = useMemo(() => {
    const q = (filters.search ?? '').trim().toLowerCase();
    const source = data?.blockers ?? [];

    if (!q) return source;

    return source.filter((item) => item.label.toLowerCase().includes(q));
  }, [data, filters.search]);

  const overdueTotal = blockers.reduce(
    (sum, item) => sum + item.overdueCount,
    0,
  );

  const offboardingRows = useMemo(() => {
    return filteredRawRows.map((r) => ({
      ...r,
      status: formatStatus(r.status),
      startedAt: formatDate(r.startedAt),
      completedAt: formatDate(r.completedAt),
      completionPercentage:
        typeof r.completionPercentage === 'number'
          ? `${r.completionPercentage}%`
          : (r.completionPercentage ?? '—'),
    }));
  }, [filteredRawRows]);

  const trendData = useMemo<BarDatum[]>(() => {
    const source = data?.trend ?? [];
    const q = (filters.search ?? '').trim().toLowerCase();

    if (!q) {
      return source.map((x) => ({
        label: x.period,
        value: x.completed,
        displayValue: String(x.completed),
      }));
    }

    const periodCounts = new Map<string, number>();

    filteredRawRows.forEach((r) => {
      if (!r.startedAt) return;
      const d = new Date(r.startedAt);
      if (Number.isNaN(d.getTime())) return;
      const period = d.toLocaleDateString('en-GB', {
        year: 'numeric',
        month: 'short',
      });
      periodCounts.set(period, (periodCounts.get(period) ?? 0) + 1);
    });

    return Array.from(periodCounts.entries()).map(([label, value]) => ({
      label,
      value,
      displayValue: String(value),
    }));
  }, [data, filters.search, filteredRawRows]);

  const departmentChart = useMemo<BarDatum[]>(() => {
    const source = data?.byDepartment ?? [];
    const q = (filters.search ?? '').trim().toLowerCase();

    if (!q) {
      return source.map((x) => ({
        label: x.label,
        value: x.completed,
        displayValue: pct(x.completionRate),
      }));
    }

    const deptCounts = new Map<string, { total: number; completed: number }>();

    filteredRawRows.forEach((r) => {
      const key = r.department ?? 'Unassigned';
      const prev = deptCounts.get(key) ?? { total: 0, completed: 0 };
      prev.total += 1;
      if (r.status === 'COMPLETED') prev.completed += 1;
      deptCounts.set(key, prev);
    });

    return Array.from(deptCounts.entries()).map(([label, v]) => ({
      label,
      value: v.completed,
      displayValue: pct(v.total > 0 ? v.completed / v.total : 0),
    }));
  }, [data, filters.search, filteredRawRows]);

  const blockersTotal = blockers.reduce(
    (sum, item) => sum + item.overdueCount,
    0,
  );

  const exportRows = useMemo(() => {
    return offboardingRows.map((r) => [
      r.employeeName,
      r.employeeId,
      r.department ?? '',
      r.status,
      r.completionPercentage,
      r.startedAt,
      r.completedAt,
      r.checklistInstanceId,
    ]);
  }, [offboardingRows]);

  const onExcel = () =>
    exportToExcelXml({
      filename: 'offboarding-report.xls',
      sheets: [
        {
          sheetName: 'Summary',
          columns: ['Metric', 'Value'],
          rows: [
            ['Started', totals.started],
            ['Completed', totals.completed],
            ['Overdue', overdueTotal],
            ['Completion Rate', pct(totals.completionRate)],
            ['Avg Completion Days', totals.avgCompletionDays],
          ],
        },
        {
          sheetName: 'Trend',
          columns: ['Period', 'Completed'],
          rows: trendData.map((x) => [x.label, x.value]),
        },
        {
          sheetName: 'By Department',
          columns: ['Department', 'Completed', 'Display'],
          rows: departmentChart.map((x) => [
            x.label,
            x.value,
            x.displayValue ?? '',
          ]),
        },
        {
          sheetName: 'Blockers',
          columns: ['Label', 'Overdue Count'],
          rows: blockers.map((x) => [x.label, x.overdueCount]),
        },
        {
          sheetName: 'Employees',
          columns: [
            'Employee Name',
            'Employee ID',
            'Department',
            'Status',
            'Completion %',
            'Started At',
            'Completed At',
            'Checklist Instance ID',
          ],
          rows: exportRows,
        },
      ],
    });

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
        filename: 'offboarding-report.pdf',
        orientation: 'portrait',
        backgroundColor: '#ffffff',
      });
    } finally {
      setIsExportingPdf(false);
    }
  };

  const tableColumns = [
    { header: 'Employee Name', accessor: 'employeeName' },
    { header: 'Employee ID', accessor: 'employeeId' },
    { header: 'Department', accessor: 'department' },
    { header: 'Status', accessor: 'status' },
    { header: 'Completion %', accessor: 'completionPercentage' },
    { header: 'Started At', accessor: 'startedAt' },
    { header: 'Completed At', accessor: 'completedAt' },
  ];

  const [page, setPage] = useState(1);
  const pageSize = 10;

  useEffect(() => {
    setPage(1);
  }, [filters.from, filters.to, filters.search, offboardingRows.length]);

  const totalRows = offboardingRows.length;
  const totalPages = Math.max(1, Math.ceil(totalRows / pageSize));
  const currentPage = Math.min(page, totalPages);

  const pageRows = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return offboardingRows.slice(start, start + pageSize);
  }, [offboardingRows, currentPage]);

  const trendChartHeight = getHorizontalChartHeight(trendData.length);
  const departmentChartHeight = getHorizontalChartHeight(
    departmentChart.length,
  );

  return (
    <div className="w-full max-w-none space-y-6 px-4 py-4 sm:px-6 sm:py-6">
      <ReportHeader
        title="Offboarding"
        breadcrumbs={['Reports', 'Offboarding']}
        action={<DownloadDataDropdown onExcel={onExcel} onPdf={onPdf} />}
      />

      <div ref={reportRef} className="rounded-2xl bg-white text-slate-900">
        <ReportSectionCard>
          <ReportSectionBody>
            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
              <input
                type="date"
                value={filters.from ?? ''}
                onChange={(e) =>
                  setFilters((f) => ({
                    ...f,
                    from: e.target.value || undefined,
                  }))
                }
                className="w-full rounded-lg border px-3 py-2 text-sm sm:w-auto"
              />

              <input
                type="date"
                value={filters.to ?? ''}
                onChange={(e) =>
                  setFilters((f) => ({
                    ...f,
                    to: e.target.value || undefined,
                  }))
                }
                className="w-full rounded-lg border px-3 py-2 text-sm sm:w-auto"
              />

              <input
                value={filters.search ?? ''}
                onChange={(e) =>
                  setFilters((f) => ({
                    ...f,
                    search: e.target.value,
                  }))
                }
                placeholder="Search employee, id, department, status..."
                className="w-full min-w-0 flex-1 rounded-lg border px-3 py-2 text-sm"
              />

              <button
                type="button"
                onClick={() => setFilters({ search: '' })}
                className="w-full rounded-lg border px-4 py-2 text-sm sm:w-auto"
              >
                Reset
              </button>
            </div>

            <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
              <Stat title="Started" value={totals.started} />
              <Stat title="Completed" value={totals.completed} />
              <Stat title="Overdue" value={overdueTotal} />
              <Stat
                title="Completion Rate"
                value={pct(totals.completionRate)}
              />
              <Stat
                title="Avg Completion Days"
                value={totals.avgCompletionDays}
              />
            </div>

            <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-2">
              <div className="w-full rounded-xl border border-slate-200 bg-white p-4 sm:p-6">
                <div className="mb-4 text-sm font-medium text-slate-900">
                  Offboarding Trend
                </div>

                {trendData.length === 0 ? (
                  <div className="text-sm text-slate-500">
                    No trend data found.
                  </div>
                ) : (
                  <BarChart
                    data={trendData}
                    height={trendChartHeight}
                    horizontal
                  />
                )}
              </div>

              <div className="w-full rounded-xl border border-slate-200 bg-white p-4 sm:p-6">
                <div className="mb-4 text-sm font-medium text-slate-900">
                  By Department
                </div>

                {departmentChart.length === 0 ? (
                  <div className="text-sm text-slate-500">
                    No department data found.
                  </div>
                ) : (
                  <BarChart
                    data={departmentChart}
                    height={departmentChartHeight}
                    horizontal
                  />
                )}
              </div>
            </div>

            <div className="w-full rounded-xl border border-slate-200 bg-white p-4 sm:p-6">
              <div className="mb-2 text-sm font-medium text-slate-900">
                Blockers Overview
              </div>
              <div className="mb-4 text-xs text-slate-500">
                Distribution of overdue blocker items in the selected range.
              </div>

              {blockers.length === 0 ? (
                <div className="text-sm text-slate-500">No blockers found.</div>
              ) : (
                <div className="space-y-5">
                  <div className="h-4 w-full overflow-hidden rounded-full bg-slate-100">
                    {blockers.map((item, index) => {
                      const width =
                        blockersTotal > 0
                          ? `${(item.overdueCount / blockersTotal) * 100}%`
                          : '0%';

                      const colors = [
                        'bg-amber-500',
                        'bg-blue-600',
                        'bg-cyan-600',
                        'bg-indigo-600',
                      ];

                      const color = colors[index % colors.length];

                      return (
                        <div
                          key={item.label}
                          className={`inline-block h-full align-top ${color}`}
                          style={{ width }}
                          title={`${item.label}: ${item.overdueCount}`}
                        />
                      );
                    })}
                  </div>

                  <div className="grid gap-4 md:grid-cols-2">
                    {blockers.map((item, index) => {
                      const colors = [
                        'bg-amber-500',
                        'bg-blue-600',
                        'bg-cyan-600',
                        'bg-indigo-600',
                      ];
                      const color = colors[index % colors.length];

                      const share =
                        blockersTotal > 0
                          ? Math.round(
                              (item.overdueCount / blockersTotal) * 100,
                            )
                          : 0;

                      return (
                        <div
                          key={item.label}
                          className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4"
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <span
                              className={`inline-block h-3 w-3 shrink-0 rounded-full ${color}`}
                            />
                            <div className="min-w-0">
                              <div className="truncate text-sm font-medium text-slate-900">
                                {item.label}
                              </div>
                              <div className="text-xs text-slate-500">
                                {share}% of blockers
                              </div>
                            </div>
                          </div>

                          <div className="shrink-0 text-xl font-semibold text-slate-900">
                            {item.overdueCount}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <div
              className={[
                'mt-6 rounded-xl border border-slate-200 bg-white p-4 sm:p-6',
                isExportingPdf ? 'overflow-visible' : '',
              ].join(' ')}
            >
              <div className="mb-4 text-sm font-semibold text-slate-900">
                Offboarding Employees
              </div>

              {isExportingPdf ? (
                <div className="overflow-visible">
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
                          Department
                        </th>
                        <th className="px-2 py-2 font-semibold text-slate-700">
                          Status
                        </th>
                        <th className="px-2 py-2 font-semibold text-slate-700">
                          Completion %
                        </th>
                        <th className="px-2 py-2 font-semibold text-slate-700">
                          Started At
                        </th>
                        <th className="px-2 py-2 font-semibold text-slate-700">
                          Completed At
                        </th>
                        <th className="px-2 py-2 font-semibold text-slate-700">
                          Checklist Instance ID
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {offboardingRows.map((row, index) => (
                        <tr
                          key={`${row.employeeId}-${row.checklistInstanceId ?? index}`}
                          className="border-b border-slate-200"
                        >
                          <td className="px-2 py-2 text-slate-900">
                            {row.employeeName ?? '—'}
                          </td>
                          <td className="px-2 py-2 text-slate-700">
                            {row.employeeId ?? '—'}
                          </td>
                          <td className="px-2 py-2 text-slate-700">
                            {row.department ?? '—'}
                          </td>
                          <td className="px-2 py-2 text-slate-700">
                            {row.status ?? '—'}
                          </td>
                          <td className="px-2 py-2 text-slate-700">
                            {row.completionPercentage ?? '—'}
                          </td>
                          <td className="px-2 py-2 text-slate-700">
                            {row.startedAt ?? '—'}
                          </td>
                          <td className="px-2 py-2 text-slate-700">
                            {row.completedAt ?? '—'}
                          </td>
                          <td className="px-2 py-2 text-slate-700">
                            {row.checklistInstanceId ?? '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <ReportTable
                    columns={tableColumns}
                    data={pageRows}
                    showTitle={false}
                    showDownload={false}
                    showSearch={false}
                    showPagination={false}
                  />
                </div>
              )}

              {!isExportingPdf ? (
                <div className="mt-4 flex flex-col gap-3 text-sm text-slate-600 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    Showing{' '}
                    {totalRows === 0 ? 0 : (currentPage - 1) * pageSize + 1} to{' '}
                    {Math.min(currentPage * pageSize, totalRows)} of {totalRows}{' '}
                    entries
                  </div>

                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                    <button
                      type="button"
                      disabled={currentPage === 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      className="rounded-md border px-3 py-1.5 disabled:opacity-50"
                    >
                      Prev
                    </button>

                    <span>
                      Page {currentPage} of {totalPages}
                    </span>

                    <button
                      type="button"
                      disabled={currentPage === totalPages}
                      onClick={() =>
                        setPage((p) => Math.min(totalPages, p + 1))
                      }
                      className="rounded-md border px-3 py-1.5 disabled:opacity-50"
                    >
                      Next
                    </button>
                  </div>
                </div>
              ) : null}
            </div>
          </ReportSectionBody>
        </ReportSectionCard>
      </div>
    </div>
  );
}
