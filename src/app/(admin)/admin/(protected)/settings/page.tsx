import { readFile } from "node:fs/promises";
import path from "node:path";
import { Suspense } from "react";
import AdminLoading from "@/app/(admin)/admin/(protected)/loading";
import { SettingsManager } from "@/components/admin/settings-manager";
import { requireAdmin } from "@/lib/auth/helpers";
import { siteConfig } from "@/lib/config/site";
import {
  getAdminSiteSettings,
  getServerIntegrationStatuses,
} from "@/lib/supabase/admin-queries";

async function readSchemaSql(): Promise<string> {
  try {
    const filePath = path.join(
      process.cwd(),
      "supabase",
      "migrations",
      "001_admin_panel_schema.sql",
    );
    return await readFile(filePath, "utf8");
  } catch {
    return "-- Migration file supabase/migrations/001_admin_panel_schema.sql not found.";
  }
}

async function SettingsContent() {
  const [admin, settingsRes, integrations, migrationSql] = await Promise.all([
    requireAdmin(),
    getAdminSiteSettings(),
    Promise.resolve(getServerIntegrationStatuses()),
    readSchemaSql(),
  ]);

  const db = settingsRes.data;

  return (
    <SettingsManager
      initialSettings={{
        academy_name: db?.academy_name ?? siteConfig.name,
        short_name: db?.short_name ?? siteConfig.shortName,
        site_description: db?.site_description ?? siteConfig.description,
        logo_url: db?.logo_url ?? "",
        enquiry_popup_enabled: db?.enquiry_popup_enabled ?? true,
      }}
      adminProfile={{
        id: admin.id,
        email: admin.email,
        fullName: admin.fullName,
        avatarUrl: admin.avatarUrl,
        lastSignInAt: admin.lastSignInAt,
      }}
      integrations={integrations}
      migrationSql={migrationSql}
      initialError={settingsRes.error}
      schemaMissing={settingsRes.schemaMissing}
      unconfigured={settingsRes.unconfigured}
    />
  );
}

export default function AdminSettingsPage() {
  return (
    <Suspense fallback={<AdminLoading />}>
      <SettingsContent />
    </Suspense>
  );
}
