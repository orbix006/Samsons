import { Suspense, type ReactNode } from "react";
import { LoadingSpinner } from "@/components/ui";
import { requireAdmin } from "@/lib/auth/helpers";

async function AdminGuard({ children }: { children: ReactNode }) {
  await requireAdmin();
  return <>{children}</>;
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
