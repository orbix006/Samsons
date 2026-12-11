import { Suspense } from "react";
import AdminLoading from "@/app/(admin)/admin/(protected)/loading";
import {
  ClassManagement,
  type ClassManagementTabId,
} from "@/components/admin/class-management";
import { getAdminClassManagementData } from "@/lib/supabase/admin-queries";

export const metadata = {
  title: "Class Management",
};

function resolveInitialTab(
  rawTab: string | string[] | undefined,
): ClassManagementTabId {
  const value = Array.isArray(rawTab) ? rawTab[0] : rawTab;
  return value === "events" ? "events" : "performance";
}

async function ClassManagementWorkspaceInner({
  searchParamsPromise,
}: {
  searchParamsPromise: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [params, workspace] = await Promise.all([
    searchParamsPromise,
    getAdminClassManagementData(),
  ]);

  const defaultTab = resolveInitialTab(params?.tab);

  return <ClassManagement workspace={workspace} defaultTab={defaultTab} />;
}

export default function AdminClassManagementPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <Suspense fallback={<AdminLoading />}>
      <ClassManagementWorkspaceInner searchParamsPromise={searchParams} />
    </Suspense>
  );
}
