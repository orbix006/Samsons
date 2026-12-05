import { Suspense } from "react";
import AdminLoading from "@/app/(admin)/admin/loading";
import { DashboardOverview } from "@/components/admin/dashboard-overview";
import { requireAdmin } from "@/lib/auth/helpers";
import {
  getAdminDashboardData,
  getServerIntegrationStatuses,
  normalizeDashboardRange,
} from "@/lib/supabase/admin-queries";

async function DashboardContent({
  searchParams,
}: {
  searchParams: Promise<{ range?: string }>;
}) {
  const resolvedParams = await searchParams;
  const range = normalizeDashboardRange(resolvedParams.range);

  const [admin, metrics, integrations] = await Promise.all([
    requireAdmin(),
    getAdminDashboardData(range),
    Promise.resolve(getServerIntegrationStatuses()),
  ]);

  const adminName =
    admin.fullName || admin.email?.split("@")[0] || "Administrator";

  return (
    <DashboardOverview
      adminName={adminName}
      metrics={metrics}
      integrations={integrations}
    />
  );
}

export default function AdminDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string }>;
}) {
  return (
    <Suspense fallback={<AdminLoading />}>
      <DashboardContent searchParams={searchParams} />
    </Suspense>
  );
}
