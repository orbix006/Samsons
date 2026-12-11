import { Suspense } from "react";
import AdminLoading from "@/app/(admin)/admin/(protected)/loading";
import { ContactManager } from "@/components/admin/contact-manager";
import {
  siteConfig,
  type AcademyBranchLocation,
} from "@/lib/config/site";
import {
  getAdminBranchLocations,
  getAdminSiteSettings,
} from "@/lib/supabase/admin-queries";

function resolveBranches(raw: unknown[] | null): AcademyBranchLocation[] {
  if (!raw || raw.length === 0) {
    return [...siteConfig.contact.branches];
  }

  const parsed: AcademyBranchLocation[] = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) continue;
    const item = entry as Record<string, unknown>;
    if (
      typeof item.id === "string" &&
      typeof item.name === "string" &&
      typeof item.location === "string" &&
      typeof item.mapsUrl === "string"
    ) {
      parsed.push({
        id: item.id,
        name: item.name,
        location: item.location,
        mapsUrl: item.mapsUrl,
        isSearchFallback: Boolean(item.isSearchFallback),
      });
    }
  }
  return parsed.length > 0 ? parsed : [...siteConfig.contact.branches];
}

async function ContactContent() {
  const [result, rawBranches] = await Promise.all([
    getAdminSiteSettings(),
    getAdminBranchLocations(),
  ]);
  const db = result.data;
  const branches = resolveBranches(rawBranches);

  return (
    <ContactManager
      initialContact={{
        phone: db?.phone?.trim() || siteConfig.contact.phone,
        alt_phone: db?.alt_phone?.trim() || siteConfig.contact.altPhone,
        email: db ? (db.email ?? "") : siteConfig.contact.email,
        address: db?.address?.trim() || siteConfig.contact.address,
        operating_hours: db?.operating_hours ?? "",
        whatsapp_number:
          db?.whatsapp_number?.trim() || siteConfig.contact.whatsappNumber,
        whatsapp_greeting:
          db?.whatsapp_greeting ?? siteConfig.contact.whatsappGreeting,
        instagram_url:
          db?.instagram_url?.trim() || siteConfig.contact.instagramUrl,
        maps_url: db?.maps_url?.trim() || siteConfig.contact.mapsUrl,
        branches,
      }}
      hasDbSettings={Boolean(db)}
      initialError={result.error}
      schemaMissing={result.schemaMissing}
      unconfigured={result.unconfigured}
    />
  );
}

export default function AdminContactPage() {
  return (
    <Suspense fallback={<AdminLoading />}>
      <ContactContent />
    </Suspense>
  );
}
