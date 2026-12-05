import { Suspense, type ReactNode } from "react";
import { AuthModalTrigger } from "@/components/auth/auth-modal-trigger";
import { EnquiryPopup } from "@/components/forms/enquiry-popup";
import { CookieNotice } from "@/components/layout/cookie-notice";
import { HeaderAuthActions } from "@/components/layout/header-auth-actions";
import { LoaderProvider } from "@/components/layout/loader-context";
import { PageLoader } from "@/components/layout/page-loader";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { VisitorTracker } from "@/components/layout/visitor-tracker";
import { buildAllowedInstruments } from "@/lib/schemas/contact";
import {
  getActiveMusicClasses,
  getPublicSiteSettings,
} from "@/lib/supabase/queries";

function AuthSlotFallback() {
  return <AuthModalTrigger autoOpenWhenUnauthenticated={false} />;
}

async function EnquiryPopupSlot() {
  const [classes, settings] = await Promise.all([
    getActiveMusicClasses(),
    getPublicSiteSettings(),
  ]);
  if (!settings.enquiryPopupEnabled) {
    return null;
  }
  const instrumentOptions = buildAllowedInstruments(
    classes.map((item) => item.name),
  );

  return <EnquiryPopup instrumentOptions={instrumentOptions} />;
}

async function FooterSlot() {
  const settings = await getPublicSiteSettings();
  return (
    <SiteFooter
      contactOverrides={{
        phone: settings.phone,
        whatsappNumber: settings.whatsappNumber,
        whatsappGreeting: settings.whatsappGreeting,
        instagramUrl: settings.instagramUrl,
        mapsUrl: settings.mapsUrl,
        description: settings.siteDescription,
      }}
    />
  );
}

export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <LoaderProvider>
      <PageLoader />
      <SiteHeader
        authSlot={
          <Suspense fallback={<AuthSlotFallback />}>
            <HeaderAuthActions />
          </Suspense>
        }
      />
      {children}
      <Suspense fallback={<SiteFooter />}>
        <FooterSlot />
      </Suspense>
      <CookieNotice />
      <VisitorTracker />
      <Suspense fallback={null}>
        <EnquiryPopupSlot />
      </Suspense>
    </LoaderProvider>
  );
}
