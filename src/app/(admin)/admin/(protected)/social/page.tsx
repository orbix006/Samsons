import { Suspense } from "react";
import AdminLoading from "@/app/(admin)/admin/(protected)/loading";
import { SocialManager } from "@/components/admin/social-manager";
import { getAdminSocialLinks } from "@/lib/supabase/admin-queries";

async function SocialContent() {
  const result = await getAdminSocialLinks();

  return (
    <SocialManager
      initialLinks={result.data}
      initialError={result.error}
      schemaMissing={result.schemaMissing}
      unconfigured={result.unconfigured}
    />
  );
}

export default function AdminSocialPage() {
  return (
    <Suspense fallback={<AdminLoading />}>
      <SocialContent />
    </Suspense>
  );
}
