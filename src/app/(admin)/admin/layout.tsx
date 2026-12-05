import { Suspense, type ReactNode } from "react";
import { AdminShell } from "@/components/admin";
import { LoadingSpinner } from "@/components/ui";
import { requireAdmin } from "@/lib/auth/helpers";
import { getAdminDashboardData } from "@/lib/supabase/admin-queries";

async function AdminGuard({ children }: { children: ReactNode }) {
  const admin = await requireAdmin();
  const dashboardStats = await getAdminDashboardData();

  return (
    <AdminShell
      admin={{
        id: admin.id,
        email: admin.email,
        fullName: admin.fullName,
      }}
      newLeadsCount={dashboardStats.leadsNew}
    >
      {children}
    </AdminShell>
  );
}

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-cream">
          <LoadingSpinner size="lg" label="Verifying admin access" />
        </div>
      }
    >
      <AdminGuard>{children}</AdminGuard>
    </Suspense>
  );
}
