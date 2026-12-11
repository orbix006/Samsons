import { cacheLife, cacheTag } from "next/cache";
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
import { DEFAULT_CLASS_OFFERINGS } from "@/lib/mock/academy-showcase";
import { buildAllowedInstruments } from "@/lib/schemas/contact";
import {
  getActiveMusicClasses,
  getPublicCmsBundle,
  getPublicSiteSettings,
  getPublicSocialLinks,
} from "@/lib/supabase/queries";

function AuthSlotFallback() {
  return <AuthModalTrigger autoOpenWhenUnauthenticated={false} />;
}

async function HeaderSlot({ authSlot }: { authSlot: ReactNode }) {
  "use cache";
  cacheLife("hours");
  cacheTag("site-settings", "social-links");

  const [settings, socialLinks] = await Promise.all([
    getPublicSiteSettings(),
    getPublicSocialLinks(),
  ]);

  return (
    <SiteHeader
      socialLinks={socialLinks}
      branding={{
        academyName: settings.academyName,
        logoUrl: settings.logoUrl || null,
      }}
      contactQuick={{
        phone: settings.phone,
        altPhone: settings.altPhone,
        whatsappNumber: settings.whatsappNumber,
        whatsappGreeting: settings.whatsappGreeting,
      }}
      authSlot={authSlot}
    />
  );
}

async function EnquiryPopupSlot() {
  const [classes, settings] = await Promise.all([
    getActiveMusicClasses(),
    getPublicSiteSettings(),
  ]);
  if (!settings.enquiryPopupEnabled) {
    return null;
  }
  const activeClassNames =
    classes.length > 0
      ? classes.map((item) => item.name)
      : DEFAULT_CLASS_OFFERINGS.map((item) => item.name);
  const instrumentOptions = buildAllowedInstruments(activeClassNames);

  return <EnquiryPopup instrumentOptions={instrumentOptions} />;
}

async function FooterSlot() {
  const [settings, cms, socialLinks] = await Promise.all([
    getPublicSiteSettings(),
    getPublicCmsBundle(),
    getPublicSocialLinks(),
  ]);
  return (
    <SiteFooter
      contactOverrides={{
        phone: settings.phone,
        altPhone: settings.altPhone,
        email: settings.email,
        address: settings.address,
        operatingHours: settings.operatingHours,
        whatsappNumber: settings.whatsappNumber,
        whatsappGreeting: settings.whatsappGreeting,
        instagramUrl: settings.instagramUrl,
        mapsUrl: settings.mapsUrl,
        branches: settings.branches,
        description: settings.siteDescription,
      }}
      socialLinks={socialLinks}
      branding={{
        academyName: settings.academyName,
        logoUrl: settings.logoUrl || null,
      }}
      footerOverrides={{
        description: cms.footer.description,
        copyrightText: cms.footer.copyrightText,
        supportingLinks: cms.footer.supportingLinks,
      }}
    />
  );
}

export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <LoaderProvider>
      <PageLoader />
      <Suspense fallback={<SiteHeader authSlot={<AuthSlotFallback />} />}>
        <HeaderSlot
          authSlot={
            <Suspense fallback={<AuthSlotFallback />}>
              <HeaderAuthActions />
            </Suspense>
          }
        />
      </Suspense>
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
