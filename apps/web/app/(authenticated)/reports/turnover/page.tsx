'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import useSWR from 'swr';
import {
  CartesianGrid,
  Legend as RechartsLegend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

import {
  ReportHeader,
  ReportSectionBody,
  ReportSectionCard,
} from '@/components/reports/ReportPageShell';
import { DownloadDataDropdown } from '@/components/reports/DownloadDataDropdown';
import { exportElementToPdf, exportToExcelXml } from '@/lib/report-export';
import { reportsApi } from '@/lib/reports.api';

import type { TurnoverReportResponse } from '@repo/contracts';

const PALETTE = [
  '#475569',
  '#2563EB',
  '#0891B2',
  '#4F46E5',
  '#0F766E',
  '#64748B',
] as const;

function getPaletteColor(index: number): string {
  return PALETTE[index % PALETTE.length] ?? '#475569';
}

function fmtDate(d: string | Date | null | undefined): string {
  if (!d) return '—';
  const date = new Date(d);
  if (Number.isNaN(date.getTime())) return '—';

  return date.toLocaleDateString('en-GB', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function toDateInputValue(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function pct(n: number | null | undefined): string {
  if (n === null || n === undefined || !Number.isFinite(n)) return '—';
  return `${Math.round(n * 100)}%`;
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

function StatCard({
  label,
  value,
  hint,
}: {
  label: string;
  value: string | number;
  hint?: string;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="text-xs font-medium uppercase tracking-wide text-slate-500">
        {label}
      </div>
      <div className="mt-2 text-2xl font-semibold text-slate-900">{value}</div>
      {hint ? <div className="mt-1 text-xs text-slate-500">{hint}</div> : null}
    </div>
  );
}

function BreakdownPanel({
  title,
  subtitle,
  items,
}: {
  title: string;
  subtitle: string;
  items: Array<{ label: string; value: number }>;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="text-sm font-medium text-slate-900">{title}</div>
      <div className="mt-1 text-xs text-slate-500">{subtitle}</div>

      <div className="mt-4 space-y-4">
        {items.length ? (
          items.map((item, index) => {
            const maxValue = items[0]?.value ?? 0;
            const width =
              maxValue > 0 ? Math.round((item.value / maxValue) * 100) : 0;

            return (
              <div key={item.label}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 break-words text-sm font-medium text-slate-900">
                    {item.label}
                  </div>
                  <div className="shrink-0 text-xs text-slate-500">
                    {item.value}
                  </div>
                </div>

                <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${Math.max(8, Math.min(100, width))}%`,
                      backgroundColor: getPaletteColor(index),
                    }}
                  />
                </div>
              </div>
            );
          })
        ) : (
          <div className="text-sm text-slate-500">No data.</div>
        )}
      </div>
    </div>
  );
}

function TurnoverTrendChart({
  data,
}: {
  data: Array<{
    period: string;
    rate: number;
    exitCount: number;
  }>;
}) {
  return (
    <div className="h-[340px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart
          data={data}
          margin={{ top: 10, right: 16, left: 0, bottom: 0 }}
        >
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis
            dataKey="period"
            tick={{ fontSize: 12 }}
            axisLine={false}
            tickLine={false}
            minTickGap={18}
          />
          <YAxis
            yAxisId="left"
            tickFormatter={(value) => `${Math.round(Number(value) * 100)}%`}
            tick={{ fontSize: 12 }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            yAxisId="right"
            orientation="right"
            allowDecimals={false}
            tick={{ fontSize: 12 }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            formatter={(value: unknown, name: unknown) => {
              const numericValue =
                typeof value === 'number' ? value : Number(value ?? 0);
              const label =
                typeof name === 'string' ? name : String(name ?? '');

              if (label === 'Turnover Rate') {
                return [`${Math.round(numericValue * 100)}%`, label];
              }

              return [String(numericValue), label];
            }}
          />
          <RechartsLegend />
          <Line
            yAxisId="left"
            type="monotone"
            dataKey="rate"
            name="Turnover Rate"
            stroke={PALETTE[1]}
            strokeWidth={3}
            dot={{ r: 4 }}
            activeDot={{ r: 6 }}
          />
          <Line
            yAxisId="right"
            type="monotone"
            dataKey="exitCount"
            name="Exits"
            stroke={PALETTE[0]}
            strokeWidth={3}
            dot={{ r: 4 }}
            activeDot={{ r: 6 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export default function TurnoverReportPage() {
  const reportRef = useRef<HTMLDivElement | null>(null);
  const [isExportingPdf, setIsExportingPdf] = useState(false);

  const defaultFrom = useMemo(() => {
    const d = new Date();
    d.setMonth(d.getMonth() - 6);
    return toDateInputValue(d);
  }, []);

  const defaultTo = useMemo(() => toDateInputValue(new Date()), []);

  const [filters, setFilters] = useState({
    from: defaultFrom,
    to: defaultTo,
    search: '',
  });

  const { data, isLoading, error } = useSWR<TurnoverReportResponse>(
    ['reports.turnover', filters.from, filters.to],
    () =>
      reportsApi.turnover({
        from: filters.from,
        to: filters.to,
      } as any),
  );

  const summary = data?.summary;
  const rows = data?.recent ?? [];
  const trend = data?.trend ?? [];

  const [page, setPage] = useState(1);
  const pageSize = 10;

  useEffect(() => {
    setPage(1);
  }, [filters.from, filters.to, filters.search]);

  const filteredRows = useMemo(() => {
    const q = filters.search.trim().toLowerCase();
    if (!q) return rows;

    return rows.filter((row) => {
      return (
        row.employeeName.toLowerCase().includes(q) ||
        row.employeeId.toLowerCase().includes(q) ||
        (row.department ?? '').toLowerCase().includes(q) ||
        (row.jobTitle ?? '').toLowerCase().includes(q) ||
        (row.employeeType ?? '').toLowerCase().includes(q)
      );
    });
  }, [rows, filters.search]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageRows = filteredRows.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize,
  );

  const trendData = useMemo(() => {
    return trend.map((item) => ({
      period: item.period,
      rate: item.turnoverRate ?? 0,
      exitCount: item.exitCount ?? 0,
    }));
  }, [trend]);

  const highestTurnoverPeriod = useMemo(() => {
    if (!trend.length) return null;
    return (
      [...trend].sort(
        (a, b) => (b.turnoverRate ?? 0) - (a.turnoverRate ?? 0),
      )[0] ?? null
    );
  }, [trend]);

  const recentExitCount = useMemo(() => {
    const now = new Date();
    const cutoff = new Date();
    cutoff.setDate(now.getDate() - 14);

    return filteredRows.filter((row) => {
      if (!row.exitDate) return false;
      const exitDate = new Date(row.exitDate);
      if (Number.isNaN(exitDate.getTime())) return false;
      return exitDate >= cutoff && exitDate <= now;
    }).length;
  }, [filteredRows]);

  const departmentItems = useMemo(() => {
    const counts = new Map<string, number>();

    filteredRows.forEach((row) => {
      const key = row.department ?? 'Unassigned';
      counts.set(key, (counts.get(key) ?? 0) + 1);
    });

    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([label, value]) => ({ label, value }));
  }, [filteredRows]);

  const employeeTypeItems = useMemo(() => {
    const counts = new Map<string, number>();

    filteredRows.forEach((row) => {
      const key = row.employeeType ?? 'Unspecified';
      counts.set(key, (counts.get(key) ?? 0) + 1);
    });

    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([label, value]) => ({ label, value }));
  }, [filteredRows]);

  const exportRows = useMemo(() => {
    return filteredRows.map((r) => [
      r.employeeName,
      r.employeeId,
      r.department ?? '',
      r.jobTitle ?? '',
      r.employeeType ?? '',
      fmtDate(r.joinDate),
      fmtDate(r.exitDate),
    ]);
  }, [filteredRows]);

  const onExcel = () => {
    exportToExcelXml({
      filename: 'turnover-report.xls',
      sheets: [
        {
          sheetName: 'Summary',
          columns: ['Metric', 'Value'],
          rows: [
            ['Total Exits', summary?.totalExits ?? 0],
            ['Avg Turnover Rate', pct(summary?.avgTurnoverRate)],
            ['Highest Turnover Period', highestTurnoverPeriod?.period ?? '—'],
            ['Highest Turnover Rate', pct(highestTurnoverPeriod?.turnoverRate)],
            ['Recent Exits', recentExitCount],
          ],
        },
        {
          sheetName: 'Trend',
          columns: ['Period', 'Turnover Rate', 'Exit Count'],
          rows: trendData.map((x) => [x.period, x.rate, x.exitCount]),
        },
        {
          sheetName: 'By Department',
          columns: ['Department', 'Exits'],
          rows: departmentItems.map((x) => [x.label, x.value]),
        },
        {
          sheetName: 'By Employee Type',
          columns: ['Employee Type', 'Exits'],
          rows: employeeTypeItems.map((x) => [x.label, x.value]),
        },
        {
          sheetName: 'Exits',
          columns: [
            'Employee Name',
            'Employee ID',
            'Department',
            'Job Title',
            'Employee Type',
            'Join Date',
            'Exit Date',
          ],
          rows: exportRows,
        },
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
        filename: 'turnover-report.pdf',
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
    filteredRows.length === 0
      ? 'Showing 0 entries'
      : `Showing ${(safePage - 1) * pageSize + 1} to ${Math.min(
          safePage * pageSize,
          filteredRows.length,
        )} of ${filteredRows.length} entries`;

  const tableRowsForView = isExportingPdf ? filteredRows : pageRows;

  return (
    <div className="w-full max-w-none space-y-6 px-4 py-4 sm:px-6 sm:py-6">
      <ReportHeader
        title="Turnover Rate"
        breadcrumbs={['Reports', 'Turnover Rate']}
        action={
          <DownloadDataDropdown
            onExcel={onExcel}
            onPdf={onPdf}
            disabled={isLoading || !data}
          />
        }
      />

      <div ref={reportRef} className="rounded-2xl bg-white text-slate-900">
        <ReportSectionCard>
          <ReportSectionBody>
            {error ? (
              <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                Failed to load turnover report.
              </div>
            ) : null}

            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
              <input
                type="date"
                value={filters.from}
                onChange={(e) =>
                  setFilters((current) => ({
                    ...current,
                    from: e.target.value || defaultFrom,
                  }))
                }
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm sm:w-44"
              />

              <input
                type="date"
                value={filters.to}
                onChange={(e) =>
                  setFilters((current) => ({
                    ...current,
                    to: e.target.value || defaultTo,
                  }))
                }
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm sm:w-44"
              />

              <input
                value={filters.search}
                onChange={(e) =>
                  setFilters((current) => ({
                    ...current,
                    search: e.target.value,
                  }))
                }
                placeholder="Search employee, department, title, type..."
                className="w-full min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-slate-200"
              />

              <button
                type="button"
                onClick={() =>
                  setFilters({
                    from: defaultFrom,
                    to: defaultTo,
                    search: '',
                  })
                }
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm sm:w-auto"
              >
                Reset
              </button>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard
                label="Total Exits"
                value={isLoading ? '—' : (summary?.totalExits ?? 0)}
              />
              <StatCard
                label="Avg Turnover Rate"
                value={isLoading ? '—' : pct(summary?.avgTurnoverRate)}
              />
              <StatCard
                label="Highest Turnover Period"
                value={isLoading ? '—' : (highestTurnoverPeriod?.period ?? '—')}
                hint={
                  highestTurnoverPeriod
                    ? pct(highestTurnoverPeriod.turnoverRate)
                    : 'No trend data'
                }
              />
              <StatCard
                label="Recent Exits"
                value={isLoading ? '—' : recentExitCount}
                hint="Exit count in the last 14 days"
              />
            </div>

            <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
              <div className="text-sm font-medium text-slate-900">
                Turnover Trend
              </div>
              <div className="mt-1 text-xs text-slate-500">
                Turnover rate and exit volume over time.
              </div>

              <div className="mt-4">
                <TurnoverTrendChart data={trendData} />
              </div>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-2">
              <BreakdownPanel
                title="Exits by Department"
                subtitle="Distribution from the filtered exits result set."
                items={departmentItems}
              />
              <BreakdownPanel
                title="Exits by Employee Type"
                subtitle="Distribution from the filtered exits result set."
                items={employeeTypeItems}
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
                          Department
                        </th>
                        <th className="px-2 py-2 font-semibold text-slate-700">
                          Job Title
                        </th>
                        <th className="px-2 py-2 font-semibold text-slate-700">
                          Employee Type
                        </th>
                        <th className="px-2 py-2 font-semibold text-slate-700">
                          Join Date
                        </th>
                        <th className="px-2 py-2 font-semibold text-slate-700">
                          Exit Date
                        </th>
                      </tr>
                    </thead>

                    <tbody>
                      {tableRowsForView.length ? (
                        tableRowsForView.map((r, idx) => (
                          <tr
                            key={`${r.employeeId}-${idx}`}
                            className="border-b border-slate-200"
                          >
                            <td className="px-2 py-2 text-slate-900">
                              {r.employeeName}
                            </td>
                            <td className="px-2 py-2 text-slate-700">
                              {r.employeeId.slice(0, 8)}
                            </td>
                            <td className="px-2 py-2 text-slate-700">
                              {r.department ?? '—'}
                            </td>
                            <td className="px-2 py-2 text-slate-700">
                              {r.jobTitle ?? '—'}
                            </td>
                            <td className="px-2 py-2 text-slate-700">
                              {r.employeeType ?? '—'}
                            </td>
                            <td className="px-2 py-2 text-slate-700">
                              {fmtDate(r.joinDate)}
                            </td>
                            <td className="px-2 py-2 text-slate-700">
                              {fmtDate(r.exitDate)}
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td
                            colSpan={7}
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
                    <table className="min-w-[980px] w-full text-sm">
                      <thead className="text-slate-500">
                        <tr className="border-b border-slate-200">
                          <th className="px-4 py-3 text-left font-medium">
                            Employee Name
                          </th>
                          <th className="px-4 py-3 text-left font-medium">
                            Employee ID
                          </th>
                          <th className="px-4 py-3 text-left font-medium">
                            Department
                          </th>
                          <th className="px-4 py-3 text-left font-medium">
                            Job Title
                          </th>
                          <th className="px-4 py-3 text-left font-medium">
                            Employee Type
                          </th>
                          <th className="px-4 py-3 text-left font-medium">
                            Join Date
                          </th>
                          <th className="px-4 py-3 text-left font-medium">
                            Exit Date
                          </th>
                        </tr>
                      </thead>

                      <tbody>
                        {isLoading ? (
                          <tr>
                            <td
                              colSpan={7}
                              className="px-4 py-6 text-center text-slate-500"
                            >
                              Loading...
                            </td>
                          </tr>
                        ) : pageRows.length ? (
                          pageRows.map((r, idx) => (
                            <tr
                              key={`${r.employeeId}-${idx}`}
                              className="border-b border-slate-200 last:border-b-0"
                            >
                              <td className="px-4 py-3">{r.employeeName}</td>
                              <td className="px-4 py-3">
                                {r.employeeId.slice(0, 8)}
                              </td>
                              <td className="px-4 py-3">
                                {r.department ?? '—'}
                              </td>
                              <td className="px-4 py-3">{r.jobTitle ?? '—'}</td>
                              <td className="px-4 py-3">
                                {r.employeeType ?? '—'}
                              </td>
                              <td className="px-4 py-3">
                                {fmtDate(r.joinDate)}
                              </td>
                              <td className="px-4 py-3">
                                {fmtDate(r.exitDate)}
                              </td>
                            </tr>
                          ))
                        ) : (
                          <tr>
                            <td
                              colSpan={7}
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
                    {isLoading ? (
                      <div className="py-6 text-center text-slate-500">
                        Loading...
                      </div>
                    ) : pageRows.length ? (
                      pageRows.map((r, idx) => (
                        <div
                          key={`${r.employeeId}-${idx}`}
                          className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
                        >
                          <div className="flex flex-col gap-3">
                            <div className="min-w-0">
                              <div className="break-words text-sm font-semibold text-slate-900">
                                {r.employeeName}
                              </div>
                              <div className="mt-1 text-xs text-slate-500">
                                {r.employeeId.slice(0, 8)}
                              </div>
                            </div>

                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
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
                                  Exit Date
                                </div>
                                <div className="text-sm text-slate-900">
                                  {fmtDate(r.exitDate)}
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
                    page={safePage}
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
