'use client';

import React, { useMemo } from 'react';

/**
 * NOTE:
 * - This file MUST export: DonutChart, Legend, BarChart
 * - DonutChart: TRUE no-gap segments (fixes visible white seams).
 * - BarChart: value labels never get cropped, and long decimals get rounded.
 */

export type DonutDatum = { label: string; value: number; color: string };

function clamp01(n: number) {
  if (n < 0) return 0;
  if (n > 1) return 1;
  return n;
}

export function DonutChart({
  data,
  size = 220,
  strokeWidth = 22,
}: {
  data: DonutDatum[];
  size?: number;
  strokeWidth?: number;
}) {
  const total = useMemo(
    () => data.reduce((sum, d) => sum + Math.max(0, d.value), 0),
    [data],
  );

  const r = (size - strokeWidth) / 2;
  const c = 2 * Math.PI * r;

  /**
   * Build segments with cumulative placement so there are NO gaps.
   * Each segment uses:
   *   dasharray = "len (c-len)"
   *   dashoffset = -startLen
   */
  const segments = useMemo(() => {
    if (total <= 0)
      return [] as Array<{ color: string; len: number; start: number }>;

    const positives = data.filter((d) => d.value > 0);
    if (!positives.length) return [];

    // lengths in path units
    const rawLens = positives.map((d) => (d.value / total) * c);

    // Fix floating/rounding drift: force sum(lens) = c by adjusting the last one
    const sum = rawLens.reduce((a, b) => a + b, 0);
    const drift = c - sum;
    if (rawLens.length > 0) {
      rawLens[rawLens.length - 1] = Math.max(
        0,
        (rawLens[rawLens.length - 1] ?? 0) + drift,
      );
    }

    let acc = 0;
    return positives.map((d, i) => {
      // Small overlap to hide anti-aliased seams between segments
      // (these look like "gaps" even when the math is correct).
      const seamOverlap = 0.8;

      const baseLen = Math.max(0, rawLens[i] ?? 0);
      const isLast = i === positives.length - 1;
      const len = Math.min(c, baseLen + (isLast ? 0 : seamOverlap));
      const start = acc;
      // Advance by the *base* length so totals remain correct.
      acc += baseLen;
      return { color: d.color, len, start };
    });
  }, [data, total, c]);

  return (
    <div className="flex items-center justify-center">
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        shapeRendering="geometricPrecision"
      >
        {/* start at 12 o'clock */}
        <g transform={`rotate(-90 ${size / 2} ${size / 2})`}>
          {/* Track (background ring) */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke="var(--muted)"
            strokeWidth={strokeWidth}
          />

          {/* Segments */}
          {segments.map((s, idx) => (
            <circle
              key={idx}
              cx={size / 2}
              cy={size / 2}
              r={r}
              fill="none"
              stroke={s.color}
              strokeWidth={strokeWidth}
              // one solid dash, rest is "gap", and we shift the start by -start
              strokeDasharray={`${s.len} ${Math.max(0, c - s.len)}`}
              strokeDashoffset={-s.start}
              strokeLinecap="round"
            />
          ))}
        </g>

        {/* Inner cutout */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r - strokeWidth / 2}
          fill="var(--card)"
        />
      </svg>
    </div>
  );
}

export function Legend({
  items,
}: {
  items: Array<{ label: string; color: string; value?: string }>;
}) {
  return (
    <div className="mt-4 flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
      {items.map((it) => (
        <div
          key={it.label}
          className="flex items-center gap-2 text-xs text-muted-foreground"
        >
          <span
            className="inline-block size-2.5 rounded-full"
            style={{ background: it.color }}
          />
          <span>{it.label}</span>
          {it.value ? (
            <span className="font-semibold text-foreground">{it.value}</span>
          ) : null}
        </div>
      ))}
    </div>
  );
}

/* ----------------------------- Bar Chart ----------------------------- */

export type BarDatum = {
  label: string;
  value: number;
  /** optional override for label shown above the bar */
  displayValue?: string;
};

function formatBarValue(v: number) {
  if (!Number.isFinite(v)) return '';
  const rounded = Math.round(v * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : String(rounded);
}

export function BarChart({
  data,
  height = 280,
  horizontal = false,
}: {
  data: BarDatum[];
  height?: number;
  horizontal?: boolean;
}) {
  const max = useMemo(() => Math.max(1, ...data.map((d) => d.value)), [data]);

  const topLabelH = 18;
  const bottomLabelH = 16;
  const gapH = 10;
  const barAreaH = Math.max(80, height - topLabelH - bottomLabelH - gapH);

  const count = Math.max(1, data.length);

  if (horizontal) {
    return (
      <div className="w-full">
        <div className="w-full space-y-3">
          {data.map((d) => {
            const frac = clamp01(d.value / max);
            const shown =
              d.displayValue ?? (d.value === 0 ? '' : formatBarValue(d.value));

            return (
              <div
                key={d.label}
                className="grid grid-cols-[8rem_1fr_3rem] items-center gap-3"
              >
                <div
                  className="truncate text-[11px] text-muted-foreground"
                  title={d.label}
                >
                  {d.label}
                </div>

                <div
                  className="h-10 w-full rounded-xl bg-muted p-1"
                  title={`${d.label}: ${d.value}`}
                >
                  <div
                    className="h-full rounded-lg bg-[linear-gradient(90deg,var(--chart-1),var(--chart-2))]"
                    style={{ width: `${Math.max(2, Math.round(frac * 100))}%` }}
                  />
                </div>

                <div
                  className="text-right text-[11px] text-muted-foreground"
                  title={shown}
                >
                  {shown}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="w-full">
      <div className="w-full px-1">
        <div
          className="grid w-full items-end gap-3"
          style={{
            height,
            gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))`,
          }}
        >
          {data.map((d) => {
            const frac = d.value / max;
            const barH = Math.round(clamp01(frac) * barAreaH);

            const shown =
              d.displayValue ?? (d.value === 0 ? '' : formatBarValue(d.value));

            return (
              <div
                key={d.label}
                className="flex min-w-0 flex-col items-center"
                style={{ height }}
              >
                <div
                  className="flex items-end justify-center text-[11px] text-muted-foreground"
                  style={{ height: topLabelH }}
                  title={shown}
                >
                  {shown}
                </div>

                <div style={{ height: gapH / 2 }} />

                <div
                  className="flex w-full items-end rounded-xl bg-muted p-1"
                  style={{ height: barAreaH + 8 }}
                  title={`${d.label}: ${d.value}`}
                >
                  <div
                    className="w-full rounded-lg bg-[linear-gradient(90deg,var(--chart-1),var(--chart-2))]"
                    style={{ height: Math.max(2, barH) }}
                  />
                </div>

                <div style={{ height: gapH / 2 }} />

                <div
                  className="flex items-start justify-center text-center text-[11px] text-muted-foreground"
                  style={{ height: bottomLabelH }}
                  title={d.label}
                >
                  <span className="line-clamp-1">{d.label}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
