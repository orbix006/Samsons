import { Suspense } from "react";
import AdminLoading from "@/app/(admin)/admin/(protected)/loading";
import { ClassesManager } from "@/components/admin/classes-manager";
import { getAdminClasses } from "@/lib/supabase/admin-queries";

export const metadata = {
  title: "Class Management",
};

async function ClassesContent() {
  const result = await getAdminClasses();

  return (
    <ClassesManager
      initialClasses={result.data.classes}
      leadCountByClass={result.data.leadCountByClass}
      extendedSchemaMissing={result.data.extendedSchemaMissing}
      initialError={result.error}
      schemaMissing={result.schemaMissing}
      unconfigured={result.unconfigured}
    />
  );
}

export default function AdminClassesPage() {
  return (
    <Suspense fallback={<AdminLoading />}>
      <ClassesContent />
    </Suspense>
  );
}
