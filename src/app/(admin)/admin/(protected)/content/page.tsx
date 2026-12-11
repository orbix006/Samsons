import { Suspense } from "react";
import AdminLoading from "@/app/(admin)/admin/(protected)/loading";
import {
  ContentManager,
  type ContentManagerTabId,
} from "@/components/admin/content-manager";
import { getAdminCmsWorkspaceData } from "@/lib/supabase/admin-queries";

function resolveInitialTab(raw?: string): ContentManagerTabId {
  if (raw === "studio") return "studio";
  if (raw === "about") return "about";
  if (raw === "story" || raw === "editorial") return "story";
  if (raw === "gallery") return "gallery";
  if (raw === "footer") return "footer";
  if (raw === "media") return "media";
  return "homepage";
}

async function WebsiteContentInner({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const [resolvedParams, workspace] = await Promise.all([
    searchParams,
    getAdminCmsWorkspaceData(),
  ]);

  return (
    <ContentManager
      workspace={workspace}
      defaultTab={resolveInitialTab(resolvedParams.tab)}
    />
  );
}

export default function AdminContentPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  return (
    <Suspense fallback={<AdminLoading />}>
      <WebsiteContentInner searchParams={searchParams} />
    </Suspense>
  );
}
