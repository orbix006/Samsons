import { Suspense } from "react";
import { redirect } from "next/navigation";
import { LoadingSpinner } from "@/components/ui";
import { requireAdmin } from "@/lib/auth/helpers";
import { siteConfig } from "@/lib/config/site";

async function AdminLoginRedirect(): Promise<never> {
  await requireAdmin();
  return redirect(siteConfig.routes.admin);
}

export default function AdminLoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-cream">
          <LoadingSpinner size="lg" label="Checking permissions" />
        </div>
      }
    >
      <AdminLoginRedirect />
    </Suspense>
  );
}
