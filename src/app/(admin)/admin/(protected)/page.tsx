import { Suspense } from "react";
import AdminLoading from "@/app/(admin)/admin/(protected)/loading";
import { DashboardOverview } from "@/components/admin/dashboard-overview";
import { getAdminDashboardData } from "@/lib/supabase/admin-queries";

function pickParam(
  raw: string | string[] | undefined,
): string | undefined {
  return Array.isArray(raw) ? raw[0] : raw;
}

async function DashboardContent({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;

  const metrics = await getAdminDashboardData({
    trafficRange: pickParam(params.trafficRange) ?? pickParam(params.range),
  });

  return <DashboardOverview metrics={metrics} />;
}

export default function AdminDashboardPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <Suspense fallback={<AdminLoading />}>
      <DashboardContent searchParams={searchParams} />
    </Suspense>
  );
}
