import { Suspense } from "react";
import AdminLoading from "@/app/(admin)/admin/loading";
import { ContentManager } from "@/components/admin/content-manager";
import {
  getAdminEditorialContent,
  getAdminStudioItems,
  getDefaultEditorialContent,
} from "@/lib/supabase/admin-queries";

async function WebsiteContentInner({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const resolvedParams = await searchParams;
  const defaultTab =
    resolvedParams.tab === "editorial" ? "editorial" : "studio";

  const [studioRes, editorialRes] = await Promise.all([
    getAdminStudioItems(),
    getAdminEditorialContent(),
  ]);

  return (
    <ContentManager
      initialStudioItems={studioRes.data}
      studioError={studioRes.error}
      studioSchemaMissing={studioRes.schemaMissing}
      initialEditorial={editorialRes.data ?? getDefaultEditorialContent()}
      hasDbEditorial={Boolean(editorialRes.data)}
      editorialError={editorialRes.error}
      editorialSchemaMissing={editorialRes.schemaMissing}
      unconfigured={studioRes.unconfigured}
      defaultTab={defaultTab}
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
