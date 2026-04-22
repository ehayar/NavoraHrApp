'use client';

import React from 'react';

export function Breadcrumbs({ items }: { items: string[] }) {
  return (
    <div className="text-xs text-muted-foreground">
      {items.map((it, idx) => (
        <span key={it}>
          {idx > 0 ? <span className="mx-1">›</span> : null}
          {it}
        </span>
      ))}
    </div>
  );
}

export function ReportHeader({
  title,
  breadcrumbs,
  action,
}: {
  title: string;
  breadcrumbs?: string[];
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
      <div>
        {breadcrumbs?.length ? <Breadcrumbs items={breadcrumbs} /> : null}
        <h1 className="mt-1 text-xl font-semibold text-foreground sm:text-2xl">
          {title}
        </h1>
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

export function PrimaryActionButton({
  children,
  onClick,
}: {
  children: React.ReactNode;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/90"
    >
      <span className="inline-block size-4 rounded bg-white/15" />
      {children}
    </button>
  );
}

export function ReportSectionCard({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`rounded-3xl border border-border bg-card shadow-sm ${className ?? ''}`.trim()}
    >
      {children}
    </div>
  );
}

export function ReportSectionBody({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`p-4 sm:p-5 ${className ?? ''}`.trim()}>{children}</div>
  );
}
