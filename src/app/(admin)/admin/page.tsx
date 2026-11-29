import { Suspense } from "react";
import { Button, Eyebrow, LoadingSpinner, SectionHeading } from "@/components/ui";
import { logoutAction } from "@/lib/auth/actions";
import { requireAdmin } from "@/lib/auth/helpers";

async function AdminTestDashboardContent() {
  const admin = await requireAdmin();

  return (
    <div className="surface-card p-6 sm:p-8 space-y-6">
      <SectionHeading
        as="h1"
        eyebrow="Protected Admin Route"
        title="Admin Verification Console"
        description="Temporary protected test page for verifying role-based access control across /admin routes."
      />

      <div className="rounded-[10px] border border-sand bg-beige/50 p-4 text-sm text-deep-navy space-y-1">
        <p>
          <span className="font-medium text-brown">User ID:</span> {admin.id}
        </p>
        <p>
          <span className="font-medium text-brown">Email:</span>{" "}
          {admin.email ?? "Unknown"}
        </p>
        <p>
          <span className="font-medium text-brown">Verified Role:</span>{" "}
          {admin.role ?? "Unverified"}
        </p>
      </div>

      <form action={logoutAction}>
        <Button type="submit" variant="secondary">
          Log Out
        </Button>
      </form>
    </div>
  );
}

export default function AdminDashboardPage() {
  return (
    <main className="min-h-screen academy-surface-cream py-14 sm:py-20">
      <div className="container-academy max-w-3xl space-y-6">
        <Eyebrow>Music Academy · RBAC</Eyebrow>
        <Suspense
          fallback={
            <div className="surface-card flex items-center justify-center p-12">
              <LoadingSpinner size="lg" label="Loading admin console" />
            </div>
          }
        >
          <AdminTestDashboardContent />
        </Suspense>
      </div>
    </main>
  );
}
