import { Suspense } from "react";
import AdminLoading from "@/app/(admin)/admin/(protected)/loading";
import { LeadsManager } from "@/components/admin/leads-manager";
import { getAdminLeads } from "@/lib/supabase/admin-queries";

async function LeadsContent() {
  const result = await getAdminLeads();

  return (
    <LeadsManager
      initialLeads={result.data.leads}
      classNames={result.data.classNames}
      initialError={result.error}
      schemaMissing={result.schemaMissing}
      unconfigured={result.unconfigured}
    />
  );
}

export default function AdminLeadsPage() {
  return (
    <Suspense fallback={<AdminLoading />}>
      <LeadsContent />
    </Suspense>
  );
}
