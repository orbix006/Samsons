"use client";

import { useId, useState } from "react";
import { BarChart3, TrendingUp } from "lucide-react";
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
  variant: "area" | "bar";
  accentTone?: "navy" | "tan";
  totalValue: number | null;
  emptyMessage: string;
  schemaMissing?: boolean;
  errorMessage?: string | null;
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
  emptyMessage,
  schemaMissing = false,
  errorMessage = null,
}: AnalyticsChartProps) {
  const gradientId = useId();
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const hasAnyPositive = series.some((pt) => pt.value > 0);
  const maxRaw = series.reduce((acc, pt) => Math.max(acc, pt.value), 0);
  const ticks = buildAxisTicks(maxRaw);
  const yMax = ticks[ticks.length - 1] || 1;

  const width = 620;
  const height = 220;
  const padLeft = 36;
  const padRight = 14;
  const padTop = 18;
  const padBottom = 32;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const strokeColor =
    accentTone === "tan" ? "var(--theme-brown)" : "var(--theme-navy)";
  const fillColor =
    accentTone === "tan" ? "var(--theme-tan)" : "var(--theme-navy)";

  const activePoint =
    hoveredIndex !== null && series[hoveredIndex] ? series[hoveredIndex] : null;

  const labelStep =
    series.length > 16 ? 5 : series.length > 10 ? 3 : series.length > 7 ? 2 : 1;

  return (
    <section className="surface-card flex flex-col justify-between gap-4 p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-[8px] border border-sand bg-beige/70 text-brown">
              {variant === "area" ? (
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

        <div className="text-right">
          {activePoint ? (
            <div className="rounded-[10px] border border-tan/50 bg-beige/70 px-3 py-1.5 text-xs">
              <span className="font-medium text-brown">{activePoint.label}:</span>{" "}
              <strong className="font-semibold text-deep-navy">
                {activePoint.value}
              </strong>
            </div>
          ) : (
            <div>
              <p className="font-serif text-2xl font-semibold leading-none text-deep-navy">
                {totalValue === null ? "—" : totalValue}
              </p>
              <p className="mt-1 text-[11px] uppercase tracking-[0.14em] text-muted">
                In Period
              </p>
            </div>
          )}
        </div>
      </div>

      {errorMessage ? (
        <div className="rounded-[12px] border border-dashed border-sand bg-beige/40 px-4 py-10 text-center text-xs text-muted">
          <p className="font-semibold text-deep-navy">
            {schemaMissing
              ? "Analytics table pending setup"
              : "Unable to load chart data"}
          </p>
          <p className="mt-1">{errorMessage}</p>
        </div>
      ) : series.length === 0 || !hasAnyPositive ? (
        <div className="rounded-[12px] border border-dashed border-sand bg-beige/35 px-4 py-12 text-center">
          <p className="text-sm font-medium text-deep-navy">
            No data recorded for this period
          </p>
          <p className="mt-1 text-xs text-muted">{emptyMessage}</p>
        </div>
      ) : (
        <div className="relative w-full overflow-x-auto">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            role="img"
            aria-label={`${title} chart`}
            className="h-auto w-full min-w-[320px] select-none overflow-visible"
            onMouseLeave={() => setHoveredIndex(null)}
          >
            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={fillColor} stopOpacity="0.26" />
                <stop offset="100%" stopColor={fillColor} stopOpacity="0.02" />
              </linearGradient>
            </defs>

            {/* Horizontal Gridlines & Integer Y Ticks */}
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
                    strokeWidth={1}
                    opacity={tick === 0 ? 0.9 : 0.6}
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

            {variant === "area" ? (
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
                      />
                      <polyline
                        fill="none"
                        stroke={strokeColor}
                        strokeWidth={2.4}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        points={linePoints}
                      />
                      {coords.map(({ x, y, pt, index }) => {
                        const isHovered = hoveredIndex === index;
                        const sliceWidth =
                          series.length > 1 ? plotW / series.length : plotW;
                        return (
                          <g key={pt.key}>
                            <rect
                              x={x - sliceWidth / 2}
                              y={padTop}
                              width={Math.max(sliceWidth, 16)}
                              height={plotH}
                              fill="transparent"
                              className="cursor-pointer"
                              onMouseEnter={() => setHoveredIndex(index)}
                              onFocus={() => setHoveredIndex(index)}
                            />
                            <circle
                              cx={x}
                              cy={y}
                              r={isHovered ? 5.5 : 3.2}
                              fill={
                                isHovered
                                  ? "var(--theme-tan)"
                                  : "var(--theme-surface-elevated)"
                              }
                              stroke={strokeColor}
                              strokeWidth={2}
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
                  const barW = Math.min(28, Math.max(8, bandW * 0.56));
                  const x = padLeft + index * bandW + (bandW - barW) / 2;
                  const barH = (pt.value / yMax) * plotH;
                  const y = padTop + plotH - barH;
                  const isHovered = hoveredIndex === index;

                  return (
                    <g
                      key={pt.key}
                      className="cursor-pointer"
                      onMouseEnter={() => setHoveredIndex(index)}
                      onFocus={() => setHoveredIndex(index)}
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
                          pt.value === 0 ? 0.18 : isHovered ? 1 : 0.82
                        }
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

              const x =
                variant === "area"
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
          <div className="h-5 w-44 rounded bg-sand/80" />
          <div className="h-3 w-56 rounded bg-beige" />
        </div>
        <div className="h-7 w-12 rounded bg-sand/70" />
      </div>
      <div className="h-44 w-full rounded-[12px] bg-beige/65" />
    </div>
  );
}
