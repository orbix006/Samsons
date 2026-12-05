import { Suspense } from "react";
import AdminLoading from "@/app/(admin)/admin/loading";
import { ContactManager } from "@/components/admin/contact-manager";
import { siteConfig } from "@/lib/config/site";
import { getAdminSiteSettings } from "@/lib/supabase/admin-queries";

async function ContactContent() {
  const result = await getAdminSiteSettings();
  const db = result.data;

  return (
    <ContactManager
      initialContact={{
        phone: db?.phone ?? siteConfig.contact.phone,
        email: db?.email ?? siteConfig.contact.email,
        address: db?.address ?? siteConfig.contact.address,
        whatsapp_number: db?.whatsapp_number ?? siteConfig.contact.whatsappNumber,
        whatsapp_greeting:
          db?.whatsapp_greeting ?? siteConfig.contact.whatsappGreeting,
        instagram_url: db?.instagram_url ?? siteConfig.contact.instagramUrl,
        maps_url: db?.maps_url ?? siteConfig.contact.mapsUrl,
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
