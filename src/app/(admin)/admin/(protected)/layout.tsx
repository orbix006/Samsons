import { Suspense, type ReactNode } from "react";
import { AdminShell } from "@/components/admin";
import { LoadingSpinner } from "@/components/ui";
import { requireAdmin } from "@/lib/auth/helpers";
import { getAdminDashboardData } from "@/lib/supabase/admin-queries";
import { getPublicSiteSettings } from "@/lib/supabase/queries";

async function AdminGuard({ children }: { children: ReactNode }) {
  const [admin, dashboardStats, settings] = await Promise.all([
    requireAdmin(),
    getAdminDashboardData(),
    getPublicSiteSettings(),
  ]);
  const unreadLeads = dashboardStats.recentLeads
    .filter((lead) => lead.status === "new")
    .slice(0, 5)
    .map((lead) => ({
      id: lead.id,
      name: lead.name || lead.email,
      instrument:
        lead.event_type ||
        lead.event_name ||
        lead.instrument ||
        (lead.lead_source === "link" ? "Booking Link" : "General Enquiry"),
      createdAt: lead.created_at,
    }));

  return (
    <AdminShell
      admin={{
        id: admin.id,
        email: admin.email,
        fullName: admin.fullName,
        avatarUrl: admin.avatarUrl,
      }}
      branding={{
        shortName: settings.shortName,
        academyName: settings.academyName,
        logoUrl: settings.logoUrl || null,
      }}
      newLeadsCount={dashboardStats.leadsNew}
      unreadLeads={unreadLeads}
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
