'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import useSWR from 'swr';

import {
  ReportHeader,
  ReportSectionBody,
  ReportSectionCard,
} from '@/components/reports/ReportPageShell';
import { BarChart, type BarDatum } from '@/components/reports/ReportCharts';
import { DownloadDataDropdown } from '@/components/reports/DownloadDataDropdown';
import ReportTable from '@/components/reports/ReportTable';

import { exportElementToPdf, exportToExcelXml } from '@/lib/report-export';
import { reportsApi } from '@/lib/reports.api';

import type { TimeOffBalanceReportResponse } from '@repo/contracts';

function toYmdLocal(year: number, month: number, day: number): string {
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(
    2,
    '0',
  )}`;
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
    <div className="mt-4 flex flex-col gap-3 text-sm text-slate-600 sm:flex-row sm:items-center sm:justify-between">
      <div>{rightText}</div>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <button
          type="button"
          onClick={onPrev}
          disabled={page <= 1}
          className="rounded-md border px-3 py-1.5 disabled:opacity-50"
        >
          Prev
        </button>

        <span>
          Page {page} of {totalPages}
        </span>

        <button
          type="button"
          onClick={onNext}
          disabled={page >= totalPages}
          className="rounded-md border px-3 py-1.5 disabled:opacity-50"
        >
          Next
        </button>
      </div>
    </div>
  );
}

function Stat({ title, value }: { title: string; value: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <div className="text-xs text-slate-500">{title}</div>
      <div className="mt-2 text-2xl font-semibold text-slate-900">
        {value ?? '—'}
      </div>
    </div>
  );
}

function getHorizontalChartHeight(count: number) {
  return Math.max(280, count * 52);
}

export default function TimeOffBalanceReportPage() {
  const reportRef = useRef<HTMLDivElement | null>(null);
  const [isExportingPdf, setIsExportingPdf] = useState(false);

  const year = new Date().getFullYear();

  const defaultFrom = useMemo(() => toYmdLocal(year, 1, 1), [year]);
  const defaultTo = useMemo(() => toYmdLocal(year, 12, 31), [year]);

  const [filters, setFilters] = useState<{
    from?: string;
    to?: string;
    search?: string;
  }>({
    from: defaultFrom,
    to: defaultTo,
    search: '',
  });

  const { data, isLoading, error } = useSWR<TimeOffBalanceReportResponse>(
    ['reports.timeoffbalance', filters.from, filters.to],
    () =>
      reportsApi.timeoffbalance({
        from: filters.from,
        to: filters.to,
      }),
  );

  const allRows = data?.rows ?? [];

  const filteredRows = useMemo(() => {
    const q = (filters.search ?? '').trim().toLowerCase();
    if (!q) return allRows;

    return allRows.filter((r) => {
      return (
        r.employeeName.toLowerCase().includes(q) ||
        r.employeeId.toLowerCase().includes(q) ||
        (r.department ?? '').toLowerCase().includes(q) ||
        (r.policyName ?? '').toLowerCase().includes(q)
      );
    });
  }, [allRows, filters.search]);

  const totals = {
    employees: filteredRows.length,
    totalRemainingDays: filteredRows.reduce(
      (sum, row) => sum + row.remainingDays,
      0,
    ),
    totalUsedDays: filteredRows.reduce((sum, row) => sum + row.usedDays, 0),
  };

  const avgRemainingDays = useMemo(() => {
    if (!filteredRows.length) return 0;
    const avg =
      filteredRows.reduce((sum, row) => sum + row.remainingDays, 0) /
      filteredRows.length;
    return Number(avg.toFixed(1));
  }, [filteredRows]);

  const distributionData = useMemo<BarDatum[]>(() => {
    const buckets = new Map<string, number>([
      ['0-5', 0],
      ['6-10', 0],
      ['11-20', 0],
      ['20+', 0],
    ]);

    for (const row of filteredRows) {
      const label =
        row.remainingDays <= 5
          ? '0-5'
          : row.remainingDays <= 10
            ? '6-10'
            : row.remainingDays <= 20
              ? '11-20'
              : '20+';

      buckets.set(label, (buckets.get(label) ?? 0) + 1);
    }

    return Array.from(buckets.entries()).map(([label, value]) => ({
      label,
      value,
      displayValue: value ? String(value) : '',
    }));
  }, [filteredRows]);

  const usageData = useMemo<BarDatum[]>(() => {
    const used = totals.totalUsedDays;
    const remaining = totals.totalRemainingDays;

    return [
      {
        label: 'Used',
        value: used,
        displayValue: String(used),
      },
      {
        label: 'Remaining',
        value: remaining,
        displayValue: String(remaining),
      },
    ];
  }, [totals.totalUsedDays, totals.totalRemainingDays]);

  const exportRows = useMemo(() => {
    return filteredRows.map((r) => [
      r.employeeName,
      r.employeeId,
      r.department ?? '',
      r.policyName ?? '',
      r.balanceDays,
      r.usedDays,
      r.remainingDays,
    ]);
  }, [filteredRows]);

  const onExcel = () => {
    exportToExcelXml({
      filename: `timeoff-balance-${year}.xls`,
      sheetName: `TimeOff ${year}`,
      columns: ['Section', 'Label', 'Value'],
      rows: [
        ['Summary', 'Employees', String(totals.employees)],
        ['Summary', 'Total Remaining Days', String(totals.totalRemainingDays)],
        ['Summary', 'Total Used Days', String(totals.totalUsedDays)],
        ['Summary', 'Avg Remaining Days', String(avgRemainingDays)],

        ...distributionData.map((item) => [
          'Remaining Balance Distribution',
          item.label,
          String(item.value),
        ]),

        ...usageData.map((item) => [
          'Used vs Remaining Days',
          item.label,
          String(item.value),
        ]),

        ...filteredRows.map((r) => [
          'Time Off Balance Records',
          r.employeeName,
          [
            r.employeeId,
            r.department ?? '',
            r.policyName ?? '',
            String(r.balanceDays),
            String(r.usedDays),
            String(r.remainingDays),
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
        filename: `timeoff-balance-${year}.pdf`,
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
    { header: 'Policy', accessor: 'policyName' },
    { header: 'Balance Days', accessor: 'balanceDays' },
    { header: 'Used Days', accessor: 'usedDays' },
    { header: 'Remaining Days', accessor: 'remainingDays' },
  ];

  const [page, setPage] = useState(1);
  const pageSize = 10;

  useEffect(() => {
    setPage(1);
  }, [filters.from, filters.to, filters.search, filteredRows.length]);

  const totalRows = filteredRows.length;
  const totalPages = Math.max(1, Math.ceil(totalRows / pageSize));
  const currentPage = Math.min(page, totalPages);

  const pageRows = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredRows.slice(start, start + pageSize);
  }, [filteredRows, currentPage]);

  const showingText =
    totalRows === 0
      ? 'Showing 0 entries'
      : `Showing ${(currentPage - 1) * pageSize + 1} to ${Math.min(
          currentPage * pageSize,
          totalRows,
        )} of ${totalRows} entries`;

  const distributionChartHeight = getHorizontalChartHeight(
    distributionData.length,
  );
  const usageChartHeight = getHorizontalChartHeight(usageData.length);

  return (
    <div className="w-full max-w-none space-y-6 px-4 py-4 sm:px-6 sm:py-6">
      <ReportHeader
        title="Time Off Balance"
        breadcrumbs={['Reports', 'Time Off Balance']}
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
                placeholder="Search employee, id, department, policy..."
                className="w-full min-w-0 flex-1 rounded-lg border px-3 py-2 text-sm"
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
                className="w-full rounded-lg border px-4 py-2 text-sm sm:w-auto"
              >
                Reset
              </button>
            </div>

            {error ? (
              <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                Failed to load time off balance report.
              </div>
            ) : null}

            <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <Stat
                title="Employees"
                value={isLoading ? '—' : totals.employees}
              />
              <Stat
                title="Total Remaining Days"
                value={isLoading ? '—' : totals.totalRemainingDays}
              />
              <Stat
                title="Total Used Days"
                value={isLoading ? '—' : totals.totalUsedDays}
              />
              <Stat
                title="Avg Remaining Days"
                value={isLoading ? '—' : avgRemainingDays}
              />
            </div>

            <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-2">
              <div className="w-full rounded-xl border border-slate-200 bg-white p-4 sm:p-6">
                <div className="mb-4 text-sm font-medium text-slate-900">
                  Remaining Balance Distribution
                </div>

                {distributionData.length === 0 ? (
                  <div className="text-sm text-slate-500">
                    No distribution data found.
                  </div>
                ) : (
                  <BarChart
                    data={distributionData}
                    height={distributionChartHeight}
                    horizontal
                  />
                )}
              </div>

              <div className="w-full rounded-xl border border-slate-200 bg-white p-4 sm:p-6">
                <div className="mb-4 text-sm font-medium text-slate-900">
                  Used vs Remaining Days
                </div>

                {usageData.length === 0 ? (
                  <div className="text-sm text-slate-500">
                    No usage data found.
                  </div>
                ) : (
                  <BarChart
                    data={usageData}
                    height={usageChartHeight}
                    horizontal
                  />
                )}
              </div>
            </div>

            <div
              className={[
                'mt-6 rounded-xl border border-slate-200 bg-white p-4 sm:p-6',
                isExportingPdf ? 'overflow-visible' : '',
              ].join(' ')}
            >
              <div className="mb-4 text-sm font-semibold text-slate-900">
                Time Off Balance Records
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
                          Policy
                        </th>
                        <th className="px-2 py-2 font-semibold text-slate-700">
                          Balance Days
                        </th>
                        <th className="px-2 py-2 font-semibold text-slate-700">
                          Used Days
                        </th>
                        <th className="px-2 py-2 font-semibold text-slate-700">
                          Remaining Days
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredRows.map((row, index) => (
                        <tr
                          key={`${row.employeeId}-${row.policyName ?? index}`}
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
                            {row.policyName ?? '—'}
                          </td>
                          <td className="px-2 py-2 text-slate-700">
                            {row.balanceDays ?? '—'}
                          </td>
                          <td className="px-2 py-2 text-slate-700">
                            {row.usedDays ?? '—'}
                          </td>
                          <td className="px-2 py-2 text-slate-700">
                            {row.remainingDays ?? '—'}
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
                <PaginationFooter
                  page={currentPage}
                  totalPages={totalPages}
                  onPrev={() => setPage((p) => Math.max(1, p - 1))}
                  onNext={() => setPage((p) => Math.min(totalPages, p + 1))}
                  rightText={showingText}
                />
              ) : null}
            </div>
          </ReportSectionBody>
        </ReportSectionCard>
      </div>
    </div>
  );
}
