import { AnalyticsChartSkeleton, StatCardSkeleton } from "@/components/admin";

export default function AdminLoading() {
  return (
    <div className="space-y-8" aria-busy="true" aria-label="Loading admin view">
      <div className="space-y-3 border-b border-sand pb-6 animate-pulse">
        <div className="h-3 w-28 rounded bg-sand/70" />
        <div className="h-9 w-64 rounded bg-sand/85" />
        <div className="h-4 w-96 max-w-full rounded bg-beige" />
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        <StatCardSkeleton />
        <StatCardSkeleton />
        <StatCardSkeleton />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <AnalyticsChartSkeleton />
        <AnalyticsChartSkeleton />
      </div>

      <div className="surface-card h-72 animate-pulse bg-surface-elevated/80" />
    </div>
  );
}
