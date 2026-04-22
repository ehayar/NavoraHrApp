'use client';

import React, { useMemo, useRef } from 'react';
import useSWR from 'swr';

import {
  ReportHeader,
  ReportSectionBody,
  ReportSectionCard,
} from '@/components/reports/ReportPageShell';

import {
  DonutChart,
  Legend,
  type DonutDatum,
} from '@/components/reports/ReportCharts';

import { DownloadDataDropdown } from '@/components/reports/DownloadDataDropdown';

import { exportElementToPdf, exportToExcelXml } from '@/lib/report-export';
import { reportsApi } from '@/lib/reports.api';

import type { HeadcountPointInTimeResponse } from '@repo/contracts';

const PALETTE = [
  '#475569',
  '#2563EB',
  '#0891B2',
  '#4F46E5',
  '#0F766E',
  '#64748B',
] as const;

function pickColor(i: number): string {
  return PALETTE[i % PALETTE.length] ?? PALETTE[0];
}

function formatEmployeeTypeLabel(label: string): string {
  return label
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export default function HeadcountReportPage() {
  const reportRef = useRef<HTMLDivElement | null>(null);

  const { data, isLoading, error } = useSWR<HeadcountPointInTimeResponse>(
    ['reports.headcount'],
    () => reportsApi.headcount({}),
  );

  const total = data?.total ?? 0;
  const departments = data?.byDepartment ?? [];
  const employeeTypes = data?.byEmployeeType ?? [];

  const deptPie = useMemo<DonutDatum[]>(() => {
    return departments.map((d, i) => ({
      label: d.label,
      value: d.value,
      color: pickColor(i),
    }));
  }, [departments]);

  const typePie = useMemo<DonutDatum[]>(() => {
    return employeeTypes.map((d, i) => ({
      label: formatEmployeeTypeLabel(d.label),
      value: d.value,
      color: pickColor(i),
    }));
  }, [employeeTypes]);

  const deptLegend = deptPie.map((d) => ({
    label: d.label,
    color: d.color,
    value: String(d.value),
  }));

  const typeLegend = typePie.map((d) => ({
    label: d.label,
    color: d.color,
    value: String(d.value),
  }));

  const largestDepartment = useMemo(() => {
    if (!departments.length) return null;
    return [...departments].sort((a, b) => b.value - a.value)[0];
  }, [departments]);

  const onExcel = () => {
    exportToExcelXml({
      filename: 'headcount-report.xls',
      sheetName: 'Headcount',
      columns: ['Section', 'Label', 'Value'],
      rows: [
        ['Summary', 'Total Headcount', String(total)],
        ['Summary', 'Departments', String(departments.length)],
        ['Summary', 'Employee Types', String(employeeTypes.length)],
        [
          'Summary',
          'Largest Department',
          largestDepartment
            ? `${largestDepartment.label} (${largestDepartment.value})`
            : '—',
        ],
        ...departments.map((d) => [
          'Headcount by Department',
          d.label,
          String(d.value),
        ]),
        ...employeeTypes.map((d) => [
          'Headcount by Employee Type',
          formatEmployeeTypeLabel(d.label),
          String(d.value),
        ]),
        ...departments.map((d) => [
          'Department Breakdown',
          d.label,
          `${d.value} employees (${total > 0 ? Math.round((d.value / total) * 100) : 0}%)`,
        ]),
      ],
    });
  };

  const onPdf = async () => {
    if (!reportRef.current) return;

    await exportElementToPdf({
      element: reportRef.current,
      filename: 'headcount-report.pdf',
      orientation: 'portrait',
      backgroundColor: '#ffffff',
    });
  };

  return (
    <div className="w-full space-y-6 px-4 py-4 sm:px-6 sm:py-6 xl:px-10 xl:py-8">
      <ReportHeader
        title="Headcount (Point-in-time)"
        breadcrumbs={['Reports', 'Headcount']}
        action={
          <DownloadDataDropdown
            onExcel={onExcel}
            onPdf={onPdf}
            disabled={isLoading || !data}
          />
        }
      />

      <div ref={reportRef} className="rounded-3xl bg-white text-slate-900">
        <ReportSectionCard>
          <ReportSectionBody>
            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                Failed to load headcount report.
              </div>
            )}

            <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
              <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="text-xs uppercase tracking-wide text-slate-500">
                  Total Headcount
                </div>

                <div className="mt-3 text-3xl font-semibold text-slate-900">
                  {isLoading ? '—' : total}
                </div>
              </div>

              <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="text-xs uppercase tracking-wide text-slate-500">
                  Departments
                </div>

                <div className="mt-3 text-3xl font-semibold text-slate-900">
                  {isLoading ? '—' : departments.length}
                </div>
              </div>

              <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="text-xs uppercase tracking-wide text-slate-500">
                  Employee Types
                </div>

                <div className="mt-3 text-3xl font-semibold text-slate-900">
                  {isLoading ? '—' : employeeTypes.length}
                </div>
              </div>

              <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="text-xs uppercase tracking-wide text-slate-500">
                  Largest Department
                </div>

                {largestDepartment ? (
                  <>
                    <div className="mt-3 text-lg font-semibold text-slate-900">
                      {largestDepartment.label}
                    </div>

                    <div className="text-sm text-slate-500">
                      {largestDepartment.value} employees
                    </div>
                  </>
                ) : (
                  <div className="mt-3 text-sm text-slate-500">
                    {isLoading ? 'Loading...' : '—'}
                  </div>
                )}
              </div>
            </div>

            <div className="mt-6 grid gap-8 2xl:grid-cols-2">
              <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="text-base font-semibold text-slate-900">
                  Headcount by Department
                </div>

                <div className="mt-6 grid gap-6 xl:grid-cols-[320px_1fr] xl:items-center">
                  <div className="flex items-center justify-center">
                    <DonutChart data={deptPie} />
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                    <Legend items={deptLegend} />
                  </div>
                </div>
              </div>

              <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="text-base font-semibold text-slate-900">
                  Headcount by Employee Type
                </div>

                <div className="mt-6 grid gap-6 xl:grid-cols-[320px_1fr] xl:items-center">
                  <div className="flex items-center justify-center">
                    <DonutChart data={typePie} />
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                    <Legend items={typeLegend} />
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="text-base font-semibold text-slate-900">
                Department Breakdown
              </div>

              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-left text-slate-500">
                      <th className="py-2">Department</th>
                      <th className="py-2">Employees</th>
                      <th className="py-2">Share</th>
                    </tr>
                  </thead>

                  <tbody>
                    {departments.map((d) => {
                      const percent =
                        total > 0 ? Math.round((d.value / total) * 100) : 0;

                      return (
                        <tr key={d.label} className="border-b border-slate-200">
                          <td className="py-2 font-medium text-slate-900">
                            {d.label}
                          </td>
                          <td className="py-2 text-slate-700">{d.value}</td>
                          <td className="py-2 text-slate-700">{percent}%</td>
                        </tr>
                      );
                    })}

                    {!isLoading && departments.length === 0 ? (
                      <tr>
                        <td
                          colSpan={3}
                          className="py-4 text-center text-slate-500"
                        >
                          No department data found.
                        </td>
                      </tr>
                    ) : null}
                  </tbody>
                </table>
              </div>
            </div>
          </ReportSectionBody>
        </ReportSectionCard>
      </div>
    </div>
  );
}
