import {
  AnalyticsChartSkeleton,
  StatCardSkeleton,
} from "@/components/admin";

export default function AdminLoading() {
  return (
    <div className="space-y-7" aria-busy="true" aria-label="Loading admin view">
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <StatCardSkeleton />
        <StatCardSkeleton />
        <StatCardSkeleton />
        <StatCardSkeleton />
      </div>

      <AnalyticsChartSkeleton />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <AnalyticsChartSkeleton />
        <AnalyticsChartSkeleton />
      </div>

      <div className="surface-card h-72 animate-pulse bg-surface-elevated/80" />
    </div>
  );
}
