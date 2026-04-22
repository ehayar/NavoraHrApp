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

import type { TimeOffScheduleReportResponse } from '@repo/contracts';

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

function shortDateLabel(d: string | Date | null | undefined): string {
  if (!d) return '—';
  const date = new Date(d);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-GB', {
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

function StatusPill({ status }: { status: string }) {
  const cls =
    status === 'APPROVED'
      ? 'bg-emerald-100 text-emerald-700'
      : status === 'REQUESTED'
        ? 'bg-amber-100 text-amber-700'
        : status === 'REJECTED'
          ? 'bg-red-100 text-red-700'
          : 'bg-slate-100 text-slate-700';

  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-medium ${cls}`}
    >
      {status}
    </span>
  );
}

function DepartmentLoadPanel({
  items,
  total,
}: {
  items: Array<{ label: string; value: number }>;
  total: number;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="text-sm font-medium text-slate-900">
        Department Leave Load
      </div>
      <div className="mt-1 text-xs text-slate-500">
        Share of requests by department in the filtered result set.
      </div>

      <div className="mt-4 space-y-4">
        {items.length ? (
          items.map((item) => {
            const pct = total > 0 ? Math.round((item.value / total) * 100) : 0;

            return (
              <div key={item.label}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="break-words text-sm font-medium text-slate-900">
                      {item.label}
                    </div>
                  </div>

                  <div className="shrink-0 text-xs text-slate-500">
                    {item.value} req • {pct}%
                  </div>
                </div>

                <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-slate-600"
                    style={{ width: `${pct}%` }}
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

function TopEmployeesPanel({
  items,
  disableImages = false,
}: {
  items: Array<{
    employeeName: string;
    employeeId: string;
    totalDays: number;
    requestCount: number;
    picture?: string | null;
  }>;
  disableImages?: boolean;
}) {
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="text-sm font-medium text-slate-900">
        Top Employees by Leave Days
      </div>
      <div className="mt-1 text-xs text-slate-500">
        Highest total leave days in the filtered result set.
      </div>

      <div className="mt-4 space-y-3">
        {items.length ? (
          items.map((item) => {
            const showImage =
              !disableImages &&
              !!item.picture &&
              !brokenImages[item.employeeId];

            return (
              <div
                key={item.employeeId}
                className="rounded-xl border border-slate-200 bg-slate-50 p-4"
              >
                <div className="flex min-w-0 items-start gap-3">
                  {showImage ? (
                    <img
                      src={item.picture!}
                      alt={item.employeeName}
                      className="h-10 w-10 shrink-0 rounded-full object-cover"
                      onError={() =>
                        setBrokenImages((prev) => ({
                          ...prev,
                          [item.employeeId]: true,
                        }))
                      }
                    />
                  ) : (
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-200 text-xs font-semibold text-slate-700">
                      {getInitials(item.employeeName) || '—'}
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <div className="break-words text-sm font-medium text-slate-900">
                      {item.employeeName}
                    </div>
                    <div className="mt-1 text-xs text-slate-500">
                      {item.requestCount} request
                      {item.requestCount === 1 ? '' : 's'}
                    </div>
                    <div className="mt-2 text-xs font-semibold text-slate-900 sm:hidden">
                      {item.totalDays} days
                    </div>
                  </div>

                  <div className="hidden shrink-0 text-right sm:block">
                    <div className="text-sm font-semibold text-slate-900">
                      {item.totalDays} days
                    </div>
                  </div>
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

function LeaveTypeTrendChart({
  data,
  lineKeys,
}: {
  data: Array<Record<string, string | number>>;
  lineKeys: Array<{ key: string; label: string; color: string }>;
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
            dataKey="label"
            tick={{ fontSize: 12 }}
            axisLine={false}
            tickLine={false}
            minTickGap={18}
          />
          <YAxis
            allowDecimals={false}
            tick={{ fontSize: 12 }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip />
          <RechartsLegend />
          {lineKeys.map((line) => (
            <Line
              key={line.key}
              type="monotone"
              dataKey={line.key}
              name={line.label}
              stroke={line.color}
              strokeWidth={3}
              dot={{ r: 4 }}
              activeDot={{ r: 6 }}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

type TimeOffEvent = NonNullable<
  TimeOffScheduleReportResponse['events']
>[number];

export default function TimeOffScheduleReportPage() {
  const reportRef = useRef<HTMLDivElement | null>(null);
  const [isExportingPdf, setIsExportingPdf] = useState(false);

  const defaultFrom = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() - 30);
    return d.toISOString().slice(0, 10);
  }, []);

  const defaultTo = useMemo(() => new Date().toISOString().slice(0, 10), []);

  const [filters, setFilters] = useState<{
    from?: string;
    to?: string;
    status?: 'REQUESTED' | 'APPROVED' | 'REJECTED';
    search?: string;
  }>({
    from: defaultFrom,
    to: defaultTo,
    status: undefined,
    search: '',
  });

  const query = useMemo(
    () => ({
      from: filters.from,
      to: filters.to,
      status: filters.status,
    }),
    [filters.from, filters.to, filters.status],
  );

  const { data, isLoading, error } = useSWR<TimeOffScheduleReportResponse>(
    ['reports.timeoffschedule', query],
    () => reportsApi.timeoffschedule(query),
  );

  const events = data?.events ?? [];

  const [page, setPage] = useState(1);
  const pageSize = 10;

  useEffect(() => {
    setPage(1);
  }, [filters.search, filters.status, filters.from, filters.to]);

  const filteredRows = useMemo(() => {
    const q = (filters.search ?? '').trim().toLowerCase();

    if (!q) return events;

    return events.filter((row) => {
      return (
        row.employeeName.toLowerCase().includes(q) ||
        row.employeeId.toLowerCase().includes(q) ||
        (row.department ?? '').toLowerCase().includes(q) ||
        (row.type ?? '').toLowerCase().includes(q) ||
        row.status.toLowerCase().includes(q) ||
        row.requestId.toLowerCase().includes(q)
      );
    });
  }, [events, filters.search]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / pageSize));
  const safePage = Math.min(page, totalPages);

  const pageRows = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredRows.slice(start, start + pageSize);
  }, [filteredRows, safePage]);

  const approvedCount = useMemo(
    () => filteredRows.filter((row) => row.status === 'APPROVED').length,
    [filteredRows],
  );

  const requestedCount = useMemo(
    () => filteredRows.filter((row) => row.status === 'REQUESTED').length,
    [filteredRows],
  );

  const rejectedCount = useMemo(
    () => filteredRows.filter((row) => row.status === 'REJECTED').length,
    [filteredRows],
  );

  const totalDays = useMemo(() => {
    return filteredRows.reduce((sum, row) => sum + (row.days ?? 0), 0);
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

  const topEmployees = useMemo(() => {
    const byEmployee = new Map<
      string,
      {
        employeeName: string;
        employeeId: string;
        totalDays: number;
        requestCount: number;
        picture?: string | null;
      }
    >();

    filteredRows.forEach((row) => {
      const existing = byEmployee.get(row.employeeId);

      if (existing) {
        existing.totalDays += row.days ?? 0;
        existing.requestCount += 1;
        if (!existing.picture && 'picture' in row) {
          existing.picture =
            (row as { picture?: string | null }).picture ?? null;
        }
      } else {
        byEmployee.set(row.employeeId, {
          employeeName: row.employeeName,
          employeeId: row.employeeId,
          totalDays: row.days ?? 0,
          requestCount: 1,
          picture:
            'picture' in row
              ? ((row as { picture?: string | null }).picture ?? null)
              : null,
        });
      }
    });

    return Array.from(byEmployee.values())
      .sort((a, b) => {
        if (b.totalDays !== a.totalDays) return b.totalDays - a.totalDays;
        return b.requestCount - a.requestCount;
      })
      .slice(0, 5);
  }, [filteredRows]);

  const leaveTypeTrend = useMemo(() => {
    const countsByType = new Map<string, number>();

    filteredRows.forEach((row) => {
      const key = (row.type ?? 'Unspecified').trim() || 'Unspecified';
      countsByType.set(key, (countsByType.get(key) ?? 0) + 1);
    });

    const topTypes = Array.from(countsByType.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([label]) => label);

    const baseLineKeys: Array<{ key: string; label: string; color: string }> =
      topTypes.map((label, index) => ({
        key: `type_${index}`,
        label,
        color: getPaletteColor(index),
      }));

    const grouped = new Map<string, Record<string, string | number>>();

    filteredRows.forEach((row: TimeOffEvent) => {
      const rawDate = row.startDate;
      const dateKey =
        typeof rawDate === 'string'
          ? rawDate.slice(0, 10)
          : new Date(rawDate).toISOString().slice(0, 10);

      if (!grouped.has(dateKey)) {
        const base: Record<string, string | number> = {
          dateKey,
          label: shortDateLabel(dateKey),
        };

        baseLineKeys.forEach((line) => {
          base[line.key] = 0;
        });

        base.other = 0;
        grouped.set(dateKey, base);
      }

      const entry = grouped.get(dateKey)!;
      const rowType = (row.type ?? 'Unspecified').trim() || 'Unspecified';
      const typeIndex = topTypes.indexOf(rowType);

      if (typeIndex >= 0) {
        const key = `type_${typeIndex}`;
        entry[key] = Number(entry[key] ?? 0) + 1;
      } else {
        entry.other = Number(entry.other ?? 0) + 1;
      }
    });

    const rows = Array.from(grouped.values()).sort((a, b) =>
      String(a.dateKey).localeCompare(String(b.dateKey)),
    );

    const hasOther = rows.some((row) => Number(row.other ?? 0) > 0);

    const lineKeys = hasOther
      ? [
          ...baseLineKeys,
          {
            key: 'other',
            label: 'Other',
            color: getPaletteColor(baseLineKeys.length),
          },
        ]
      : baseLineKeys;

    return {
      rows,
      lineKeys,
    };
  }, [filteredRows]);

  const exportRows = useMemo(() => {
    return filteredRows.map((row) => [
      row.employeeName,
      row.employeeId,
      row.department ?? '',
      row.type ?? '',
      row.status,
      fmtDate(row.startDate),
      fmtDate(row.endDate),
      row.days ?? '',
      row.requestId,
    ]);
  }, [filteredRows]);

  const onExcel = () => {
    exportToExcelXml({
      filename: 'timeoff-schedule.xls',
      sheets: [
        {
          sheetName: 'Summary',
          columns: ['Metric', 'Value'],
          rows: [
            ['Requests', filteredRows.length],
            ['Approved', approvedCount],
            ['Requested', requestedCount],
            ['Rejected', rejectedCount],
            ['Total Days', totalDays],
          ],
        },
        {
          sheetName: 'Leave Type Trend',
          columns: [
            'Date',
            'Label',
            ...leaveTypeTrend.lineKeys.map((line) => line.label),
          ],
          rows: leaveTypeTrend.rows.map((row) => [
            row.dateKey as string,
            row.label as string,
            ...leaveTypeTrend.lineKeys.map((line) =>
              Number(row[line.key] ?? 0),
            ),
          ]),
        },
        {
          sheetName: 'Top Employees',
          columns: ['Employee Name', 'Employee ID', 'Requests', 'Total Days'],
          rows: topEmployees.map((x) => [
            x.employeeName,
            x.employeeId,
            x.requestCount,
            x.totalDays,
          ]),
        },
        {
          sheetName: 'By Department',
          columns: ['Department', 'Requests'],
          rows: departmentItems.map((x) => [x.label, x.value]),
        },
        {
          sheetName: 'Requests',
          columns: [
            'Employee Name',
            'Employee ID',
            'Department',
            'Type',
            'Status',
            'Start Date',
            'End Date',
            'Days',
            'Request ID',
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
        filename: 'timeoff-schedule.pdf',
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
        title="Time Off Schedule"
        breadcrumbs={['Reports', 'Time Off Schedule']}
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
            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
              <input
                value={filters.search ?? ''}
                onChange={(e) =>
                  setFilters((current) => ({
                    ...current,
                    search: e.target.value,
                  }))
                }
                placeholder="Search employee, department, leave type, request id..."
                className="w-full min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-slate-200"
              />

              <select
                value={filters.status ?? ''}
                onChange={(e) =>
                  setFilters((current) => ({
                    ...current,
                    status: (e.target.value || undefined) as
                      | 'REQUESTED'
                      | 'APPROVED'
                      | 'REJECTED'
                      | undefined,
                  }))
                }
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm sm:w-48"
              >
                <option value="">All Statuses</option>
                <option value="REQUESTED">Requested</option>
                <option value="APPROVED">Approved</option>
                <option value="REJECTED">Rejected</option>
              </select>

              <input
                type="date"
                value={filters.from ?? ''}
                onChange={(e) =>
                  setFilters((current) => ({
                    ...current,
                    from: e.target.value || undefined,
                  }))
                }
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm sm:w-44"
              />

              <input
                type="date"
                value={filters.to ?? ''}
                onChange={(e) =>
                  setFilters((current) => ({
                    ...current,
                    to: e.target.value || undefined,
                  }))
                }
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm sm:w-44"
              />

              <button
                type="button"
                onClick={() =>
                  setFilters({
                    from: defaultFrom,
                    to: defaultTo,
                    status: undefined,
                    search: '',
                  })
                }
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm sm:w-auto"
              >
                Reset
              </button>
            </div>

            {error ? (
              <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                Failed to load time off schedule report.
              </div>
            ) : null}

            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard label="Requests" value={filteredRows.length} />
              <StatCard label="Approved" value={approvedCount} />
              <StatCard label="Requested" value={requestedCount} />
              <StatCard
                label="Rejected / Days"
                value={`${rejectedCount} / ${totalDays}`}
              />
            </div>

            <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
              <div className="text-sm font-medium text-slate-900">
                Leave Type Trend
              </div>
              <div className="mt-1 text-xs text-slate-500">
                Top leave types per day based on the filtered result set.
              </div>

              <div className="mt-4">
                <LeaveTypeTrendChart
                  data={leaveTypeTrend.rows}
                  lineKeys={leaveTypeTrend.lineKeys}
                />
              </div>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-2">
              <TopEmployeesPanel
                items={topEmployees}
                disableImages={isExportingPdf}
              />
              <DepartmentLoadPanel
                items={departmentItems}
                total={filteredRows.length}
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
                          Type
                        </th>
                        <th className="px-2 py-2 font-semibold text-slate-700">
                          Status
                        </th>
                        <th className="px-2 py-2 font-semibold text-slate-700">
                          Start Date
                        </th>
                        <th className="px-2 py-2 font-semibold text-slate-700">
                          End Date
                        </th>
                        <th className="px-2 py-2 font-semibold text-slate-700">
                          Days
                        </th>
                        <th className="px-2 py-2 font-semibold text-slate-700">
                          Request ID
                        </th>
                      </tr>
                    </thead>

                    <tbody>
                      {tableRowsForView.length ? (
                        tableRowsForView.map((row) => (
                          <tr
                            key={row.requestId}
                            className="border-b border-slate-200"
                          >
                            <td className="px-2 py-2 text-slate-900">
                              {row.employeeName}
                            </td>
                            <td className="px-2 py-2 text-slate-700">
                              {row.employeeId.slice(0, 8)}
                            </td>
                            <td className="px-2 py-2 text-slate-700">
                              {row.department ?? '—'}
                            </td>
                            <td className="px-2 py-2 text-slate-700">
                              {row.type ?? '—'}
                            </td>
                            <td className="px-2 py-2">
                              <StatusPill status={row.status} />
                            </td>
                            <td className="px-2 py-2 text-slate-700">
                              {fmtDate(row.startDate)}
                            </td>
                            <td className="px-2 py-2 text-slate-700">
                              {fmtDate(row.endDate)}
                            </td>
                            <td className="px-2 py-2 text-slate-700">
                              {row.days ?? '—'}
                            </td>
                            <td className="px-2 py-2 text-slate-700">
                              {row.requestId}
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
                    <table className="min-w-[1080px] w-full text-sm">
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
                            Type
                          </th>
                          <th className="px-4 py-3 text-left font-medium">
                            Status
                          </th>
                          <th className="px-4 py-3 text-left font-medium">
                            Start Date
                          </th>
                          <th className="px-4 py-3 text-left font-medium">
                            End Date
                          </th>
                          <th className="px-4 py-3 text-left font-medium">
                            Days
                          </th>
                          <th className="px-4 py-3 text-left font-medium">
                            Request ID
                          </th>
                        </tr>
                      </thead>

                      <tbody>
                        {isLoading ? (
                          <tr>
                            <td
                              colSpan={9}
                              className="px-4 py-6 text-center text-slate-500"
                            >
                              Loading...
                            </td>
                          </tr>
                        ) : pageRows.length ? (
                          pageRows.map((row) => (
                            <tr
                              key={row.requestId}
                              className="border-b border-slate-200 last:border-b-0"
                            >
                              <td className="px-4 py-3">{row.employeeName}</td>
                              <td className="px-4 py-3">
                                {row.employeeId.slice(0, 8)}
                              </td>
                              <td className="px-4 py-3">
                                {row.department ?? '—'}
                              </td>
                              <td className="px-4 py-3">{row.type ?? '—'}</td>
                              <td className="px-4 py-3">
                                <StatusPill status={row.status} />
                              </td>
                              <td className="px-4 py-3">
                                {fmtDate(row.startDate)}
                              </td>
                              <td className="px-4 py-3">
                                {fmtDate(row.endDate)}
                              </td>
                              <td className="px-4 py-3">{row.days ?? '—'}</td>
                              <td className="px-4 py-3">{row.requestId}</td>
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
                    {isLoading ? (
                      <div className="py-6 text-center text-slate-500">
                        Loading...
                      </div>
                    ) : pageRows.length ? (
                      pageRows.map((row) => (
                        <div
                          key={row.requestId}
                          className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
                        >
                          <div className="flex flex-col gap-3">
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0">
                                <div className="text-sm font-semibold text-slate-900">
                                  {row.employeeName}
                                </div>
                                <div className="mt-1 break-all text-xs text-slate-500">
                                  {row.employeeId.slice(0, 8)}
                                </div>
                              </div>
                              <StatusPill status={row.status} />
                            </div>

                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                              <div>
                                <div className="text-xs text-slate-500">
                                  Department
                                </div>
                                <div className="text-sm text-slate-900">
                                  {row.department ?? '—'}
                                </div>
                              </div>

                              <div>
                                <div className="text-xs text-slate-500">
                                  Type
                                </div>
                                <div className="text-sm text-slate-900">
                                  {row.type ?? '—'}
                                </div>
                              </div>

                              <div>
                                <div className="text-xs text-slate-500">
                                  Start Date
                                </div>
                                <div className="text-sm text-slate-900">
                                  {fmtDate(row.startDate)}
                                </div>
                              </div>

                              <div>
                                <div className="text-xs text-slate-500">
                                  End Date
                                </div>
                                <div className="text-sm text-slate-900">
                                  {fmtDate(row.endDate)}
                                </div>
                              </div>

                              <div>
                                <div className="text-xs text-slate-500">
                                  Days
                                </div>
                                <div className="text-sm text-slate-900">
                                  {row.days ?? '—'}
                                </div>
                              </div>

                              <div className="sm:col-span-2">
                                <div className="text-xs text-slate-500">
                                  Request ID
                                </div>
                                <div className="break-all text-sm text-slate-900">
                                  {row.requestId}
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
                    onPrev={() =>
                      setPage((current) => Math.max(1, current - 1))
                    }
                    onNext={() =>
                      setPage((current) => Math.min(totalPages, current + 1))
                    }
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
