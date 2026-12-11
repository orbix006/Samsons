"use client";

import { useId, useState, type ReactNode } from "react";
import { BarChart3, Music2, RefreshCw, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui";
import type { InstrumentDistributionPoint } from "@/lib/supabase/admin-queries";
import { cn } from "@/lib/utils/cn";

export interface AnalyticsPoint {
  key: string;
  label: string;
  value: number;
}

export interface AnalyticsChartProps {
  title: string;
  subtitle: string;
  series: AnalyticsPoint[];
  variant: "line" | "area" | "bar";
  accentTone?: "navy" | "tan";
  totalValue: number | null;
  totalLabel?: string;
  metricUnit?: string;
  emptyMessage: string;
  schemaMissing?: boolean;
  errorMessage?: string | null;
  onRetry?: () => void;
  filterBar?: ReactNode;
  isLoading?: boolean;
}

function buildAxisTicks(maxVal: number): number[] {
  if (maxVal <= 1) return [0, 1];
  if (maxVal <= 4) return Array.from({ length: maxVal + 1 }, (_, i) => i);
  const step = Math.ceil(maxVal / 4);
  return [0, step, step * 2, step * 3, step * 4];
}

export function AnalyticsChart({
  title,
  subtitle,
  series,
  variant,
  accentTone = "navy",
  totalValue,
  totalLabel = "In Selected Period",
  metricUnit = "total",
  emptyMessage,
  schemaMissing = false,
  errorMessage = null,
  onRetry,
  filterBar,
  isLoading = false,
}: AnalyticsChartProps) {
  const gradientId = useId();
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const hasAnyPositive = series.some((pt) => pt.value > 0);
  const maxRaw = series.reduce((acc, pt) => Math.max(acc, pt.value), 0);
  const ticks = buildAxisTicks(maxRaw);
  const yMax = ticks[ticks.length - 1] || 1;

  const width = 760;
  const height = 240;
  const padLeft = 40;
  const padRight = 18;
  const padTop = 22;
  const padBottom = 34;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const strokeColor =
    accentTone === "tan" ? "var(--theme-brown)" : "var(--theme-navy)";
  const fillColor =
    accentTone === "tan" ? "var(--theme-tan)" : "var(--theme-navy)";

  const activePoint =
    hoveredIndex !== null && series[hoveredIndex] ? series[hoveredIndex] : null;

  const labelStep =
    series.length > 60
      ? 14
      : series.length > 24
        ? 5
        : series.length > 16
          ? 4
          : series.length > 10
            ? 3
            : series.length > 7
              ? 2
              : 1;

  const isLineLike = variant === "line" || variant === "area";

  const activeCoords = (() => {
    if (hoveredIndex === null || !series[hoveredIndex]) return null;
    const x = isLineLike
      ? series.length === 1
        ? padLeft + plotW / 2
        : padLeft + (hoveredIndex / (series.length - 1)) * plotW
      : padLeft +
        (hoveredIndex + 0.5) * (plotW / Math.max(series.length, 1));
    const y = padTop + plotH - (series[hoveredIndex].value / yMax) * plotH;
    return {
      leftPct: (x / width) * 100,
      topPct: Math.max(4, Math.min(72, (y / height) * 100 - 14)),
    };
  })();

  const formatTooltipDate = (key: string, fallbackLabel: string): string => {
    if (/^\d{4}-\d{2}-\d{2}$/.test(key)) {
      const [y, m, d] = key.split("-").map(Number);
      return new Intl.DateTimeFormat("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        timeZone: "UTC",
      }).format(new Date(Date.UTC(y, (m || 1) - 1, d || 1)));
    }
    if (/^\d{4}-\d{2}$/.test(key)) {
      const [y, m] = key.split("-").map(Number);
      return new Intl.DateTimeFormat("en-US", {
        month: "long",
        year: "numeric",
        timeZone: "UTC",
      }).format(new Date(Date.UTC(y, (m || 1) - 1, 1)));
    }
    return fallbackLabel;
  };

  return (
    <section className="surface-card flex flex-col justify-between gap-4 p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-[8px] border border-sand bg-beige/70 text-brown">
              {isLineLike ? (
                <TrendingUp aria-hidden="true" className="h-3.5 w-3.5" />
              ) : (
                <BarChart3 aria-hidden="true" className="h-3.5 w-3.5" />
              )}
            </span>
            <h3 className="font-serif text-xl font-semibold text-deep-navy sm:text-2xl">
              {title}
            </h3>
          </div>
          <p className="text-xs text-muted">{subtitle}</p>
        </div>

        <div className="text-right tabular-nums">
          <p className="font-serif text-2xl font-semibold leading-none text-deep-navy">
            {totalValue === null ? "—" : totalValue}
          </p>
          <p className="mt-1 text-[11px] uppercase tracking-[0.14em] text-muted">
            {totalLabel}
          </p>
        </div>
      </div>

      {filterBar ? (
        <div className="border-t border-sand/65 pt-3">{filterBar}</div>
      ) : null}

      {isLoading ? (
        <div
          aria-busy="true"
          className="h-52 w-full animate-pulse rounded-[12px] bg-beige/70"
        />
      ) : errorMessage ? (
        <div className="rounded-[12px] border border-dashed border-error/35 bg-error/5 px-4 py-10 text-center text-xs text-muted">
          <p className="font-semibold text-deep-navy">
            Unable to load analytics. Please try again.
          </p>
          {!schemaMissing ? <p className="mt-1">{errorMessage}</p> : null}
          {onRetry ? (
            <div className="mt-4">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
                onClick={onRetry}
              >
                Retry
              </Button>
            </div>
          ) : null}
        </div>
      ) : series.length === 0 || !hasAnyPositive ? (
        <div className="rounded-[12px] border border-dashed border-sand bg-beige/35 px-4 py-12 text-center">
          <p className="text-sm font-medium text-deep-navy">{emptyMessage}</p>
        </div>
      ) : (
        <div className="relative w-full">
          {activePoint && activeCoords ? (
            <div
              role="status"
              aria-live="polite"
              style={{
                left: `${Math.min(84, Math.max(16, activeCoords.leftPct))}%`,
                top: `${activeCoords.topPct}%`,
              }}
              className="pointer-events-none absolute z-10 -translate-x-1/2 rounded-[8px] border border-tan/75 bg-[#0C1629] px-2.5 py-1.5 text-[11px] text-[#FAF6EE] shadow-elevated transition-all duration-150 whitespace-nowrap"
            >
              <span className="font-medium text-[#CFA67E]">
                {formatTooltipDate(activePoint.key, activePoint.label)}
              </span>
              {" · "}
              <strong className="font-semibold">
                {activePoint.value} {metricUnit}
              </strong>
            </div>
          ) : null}

          <svg
            viewBox={`0 0 ${width} ${height}`}
            role="img"
            aria-label={`${title} chart`}
            className="h-auto w-full select-none overflow-visible"
            onMouseLeave={() => setHoveredIndex(null)}
          >
            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={fillColor} stopOpacity="0.22" />
                <stop offset="100%" stopColor={fillColor} stopOpacity="0.02" />
              </linearGradient>
            </defs>

            {/* Visible Y-Axis Spine */}
            <line
              x1={padLeft}
              y1={padTop}
              x2={padLeft}
              y2={padTop + plotH}
              stroke="var(--theme-sand)"
              strokeWidth={1.2}
            />

            {/* Horizontal Gridlines & Integer Y-Axis Ticks */}
            {ticks.map((tick) => {
              const y = padTop + plotH - (tick / yMax) * plotH;
              return (
                <g key={tick}>
                  <line
                    x1={padLeft}
                    y1={y}
                    x2={width - padRight}
                    y2={y}
                    stroke="var(--theme-sand)"
                    strokeDasharray={tick === 0 ? undefined : "3 4"}
                    strokeWidth={tick === 0 ? 1.2 : 1}
                    opacity={tick === 0 ? 1 : 0.65}
                  />
                  <text
                    x={padLeft - 8}
                    y={y + 3.5}
                    textAnchor="end"
                    className="fill-[var(--theme-muted)] text-[10px] font-sans"
                  >
                    {tick}
                  </text>
                </g>
              );
            })}

            {isLineLike ? (
              <>
                {(() => {
                  const coords = series.map((pt, index) => {
                    const x =
                      series.length === 1
                        ? padLeft + plotW / 2
                        : padLeft + (index / (series.length - 1)) * plotW;
                    const y = padTop + plotH - (pt.value / yMax) * plotH;
                    return { x, y, pt, index };
                  });

                  const linePoints = coords.map((c) => `${c.x},${c.y}`).join(" ");
                  const areaPoints = [
                    `${coords[0].x},${padTop + plotH}`,
                    linePoints,
                    `${coords[coords.length - 1].x},${padTop + plotH}`,
                  ].join(" ");

                  return (
                    <>
                      <polygon
                        points={areaPoints}
                        fill={`url(#${gradientId})`}
                        className="transition-all duration-300 ease-out"
                      />
                      <polyline
                        fill="none"
                        stroke={strokeColor}
                        strokeWidth={2.4}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        points={linePoints}
                        className="transition-all duration-300 ease-out"
                      />
                      {coords.map(({ x, y, pt, index }) => {
                        const isHovered = hoveredIndex === index;
                        const sliceWidth =
                          series.length > 1 ? plotW / series.length : plotW;
                        return (
                          <g key={pt.key}>
                            {isHovered ? (
                              <line
                                x1={x}
                                y1={padTop}
                                x2={x}
                                y2={padTop + plotH}
                                stroke="var(--theme-tan)"
                                strokeDasharray="3 3"
                                strokeWidth={1.2}
                              />
                            ) : null}
                            <rect
                              x={x - sliceWidth / 2}
                              y={padTop}
                              width={Math.max(sliceWidth, 16)}
                              height={plotH}
                              fill="transparent"
                              tabIndex={0}
                              role="button"
                              aria-label={`${formatTooltipDate(pt.key, pt.label)}: ${pt.value} ${metricUnit}`}
                              className="cursor-pointer focus:outline-none"
                              onMouseEnter={() => setHoveredIndex(index)}
                              onFocus={() => setHoveredIndex(index)}
                              onClick={() => setHoveredIndex(index)}
                            />
                            <circle
                              cx={x}
                              cy={y}
                              r={isHovered ? 5.5 : series.length > 45 ? 2.2 : 3.2}
                              fill={
                                isHovered
                                  ? "var(--theme-tan)"
                                  : "var(--theme-surface-elevated)"
                              }
                              stroke={strokeColor}
                              strokeWidth={isHovered ? 2.4 : 1.8}
                              className="pointer-events-none transition-all duration-150"
                            />
                          </g>
                        );
                      })}
                    </>
                  );
                })()}
              </>
            ) : (
              <>
                {series.map((pt, index) => {
                  const bandW = plotW / Math.max(series.length, 1);
                  const barW = Math.min(26, Math.max(6, bandW * 0.56));
                  const x = padLeft + index * bandW + (bandW - barW) / 2;
                  const barH = (pt.value / yMax) * plotH;
                  const y = padTop + plotH - barH;
                  const isHovered = hoveredIndex === index;

                  return (
                    <g
                      key={pt.key}
                      tabIndex={0}
                      role="button"
                      aria-label={`${formatTooltipDate(pt.key, pt.label)}: ${pt.value} ${metricUnit}`}
                      className="cursor-pointer focus:outline-none"
                      onMouseEnter={() => setHoveredIndex(index)}
                      onFocus={() => setHoveredIndex(index)}
                      onClick={() => setHoveredIndex(index)}
                    >
                      <rect
                        x={padLeft + index * bandW}
                        y={padTop}
                        width={bandW}
                        height={plotH}
                        fill="transparent"
                      />
                      <rect
                        x={x}
                        y={barH > 0 ? y : padTop + plotH - 2}
                        width={barW}
                        height={Math.max(barH, pt.value > 0 ? 3 : 2)}
                        rx={4}
                        fill={fillColor}
                        opacity={
                          pt.value === 0 ? 0.18 : isHovered ? 1 : 0.85
                        }
                        className="transition-all duration-200"
                      />
                    </g>
                  );
                })}
              </>
            )}

            {/* X-Axis Labels */}
            {series.map((pt, index) => {
              const showLabel =
                index === 0 ||
                index === series.length - 1 ||
                index % labelStep === 0;
              if (!showLabel) return null;

              const x = isLineLike
                ? series.length === 1
                  ? padLeft + plotW / 2
                  : padLeft + (index / (series.length - 1)) * plotW
                : padLeft +
                  (index + 0.5) * (plotW / Math.max(series.length, 1));

              return (
                <text
                  key={`x-${pt.key}`}
                  x={x}
                  y={height - 10}
                  textAnchor="middle"
                  className={cn(
                    "fill-[var(--theme-muted)] text-[10px] font-sans",
                    hoveredIndex === index
                      ? "fill-[var(--theme-deep-navy)] font-semibold"
                      : null,
                  )}
                >
                  {pt.label}
                </text>
              );
            })}
          </svg>
        </div>
      )}
    </section>
  );
}

export function AnalyticsChartSkeleton() {
  return (
    <div className="surface-card flex flex-col gap-5 p-6 animate-pulse">
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-2">
          <div className="h-5 w-48 rounded bg-sand/80" />
          <div className="h-3 w-64 rounded bg-beige" />
        </div>
        <div className="h-7 w-14 rounded bg-sand/70" />
      </div>
      <div className="h-48 w-full rounded-[12px] bg-beige/65" />
    </div>
  );
}

export interface InstrumentDistributionChartProps {
  title: string;
  subtitle: string;
  items: InstrumentDistributionPoint[];
  totalValue: number | null;
  emptyMessage: string;
  schemaMissing?: boolean;
  errorMessage?: string | null;
}

export function InstrumentDistributionChart({
  title,
  subtitle,
  items,
  totalValue,
  emptyMessage,
  schemaMissing = false,
  errorMessage = null,
}: InstrumentDistributionChartProps) {
  const [hoveredInstrument, setHoveredInstrument] = useState<string | null>(
    null,
  );

  const maxCount = items.reduce(
    (max, item) => Math.max(max, item.count),
    0,
  );
  const activeItem =
    hoveredInstrument !== null
      ? items.find((item) => item.instrument === hoveredInstrument) ?? null
      : null;

  return (
    <section className="surface-card flex flex-col gap-5 p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-[8px] border border-sand bg-beige/70 text-brown">
              <Music2 aria-hidden="true" className="h-3.5 w-3.5" />
            </span>
            <h3 className="font-serif text-xl font-semibold text-deep-navy sm:text-2xl">
              {title}
            </h3>
          </div>
          <p className="text-xs text-muted">{subtitle}</p>
        </div>

        <div className="text-right">
          {activeItem ? (
            <div className="rounded-[10px] border border-tan/50 bg-beige/70 px-3 py-1.5 text-xs">
              <span className="font-medium text-brown">
                {activeItem.instrument}:
              </span>{" "}
              <strong className="font-semibold text-deep-navy">
                {activeItem.count} ({activeItem.sharePct}%)
              </strong>
            </div>
          ) : (
            <div>
              <p className="font-serif text-2xl font-semibold leading-none text-deep-navy">
                {totalValue === null ? "—" : totalValue}
              </p>
              <p className="mt-1 text-[11px] uppercase tracking-[0.14em] text-muted">
                Enquiries in Period
              </p>
            </div>
          )}
        </div>
      </div>

      {errorMessage ? (
        <div className="rounded-[12px] border border-dashed border-sand bg-beige/40 px-4 py-10 text-center text-xs text-muted">
          <p className="font-semibold text-deep-navy">
            {schemaMissing
              ? "Leads table pending setup"
              : "Unable to load instrument distribution"}
          </p>
          <p className="mt-1">{errorMessage}</p>
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-[12px] border border-dashed border-sand bg-beige/35 px-4 py-10 text-center">
          <p className="text-sm font-medium text-deep-navy">
            No enquiries recorded for this period
          </p>
          <p className="mt-1 text-xs text-muted">{emptyMessage}</p>
        </div>
      ) : (
        <div
          className="grid grid-cols-1 gap-3 md:grid-cols-2"
          onMouseLeave={() => setHoveredInstrument(null)}
        >
          {items.map((item, index) => {
            const relativeWidth =
              maxCount > 0 ? Math.max(8, (item.count / maxCount) * 100) : 0;
            const isHovered = hoveredInstrument === item.instrument;

            return (
              <div
                key={item.instrument}
                onMouseEnter={() => setHoveredInstrument(item.instrument)}
                className={cn(
                  "rounded-[10px] border px-3.5 py-3 transition-colors duration-150",
                  isHovered
                    ? "border-tan bg-beige/70"
                    : "border-sand/80 bg-beige/35",
                )}
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="truncate font-semibold text-deep-navy">
                    {item.instrument}
                  </span>
                  <span className="shrink-0 tabular-nums text-muted">
                    <strong className="font-semibold text-deep-navy">
                      {item.count}
                    </strong>{" "}
                    <span>({item.sharePct}%)</span>
                  </span>
                </div>

                <div
                  role="progressbar"
                  aria-label={`${item.instrument} enquiries`}
                  aria-valuenow={item.count}
                  aria-valuemin={0}
                  aria-valuemax={maxCount}
                  className="mt-2 h-2 w-full overflow-hidden rounded-full bg-sand/60"
                >
                  <div
                    className={cn(
                      "h-full rounded-full transition-all duration-300",
                      index === 0 ? "bg-navy" : "bg-tan",
                    )}
                    style={{ width: `${relativeWidth}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

export function InstrumentDistributionChartSkeleton() {
  return (
    <div className="surface-card flex flex-col gap-5 p-6 animate-pulse">
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-2">
          <div className="h-5 w-56 rounded bg-sand/80" />
          <div className="h-3 w-64 rounded bg-beige" />
        </div>
        <div className="h-7 w-14 rounded bg-sand/70" />
      </div>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <div className="h-14 rounded-[10px] bg-beige/65" />
        <div className="h-14 rounded-[10px] bg-beige/65" />
        <div className="h-14 rounded-[10px] bg-beige/65" />
        <div className="h-14 rounded-[10px] bg-beige/65" />
      </div>
    </div>
  );
}
