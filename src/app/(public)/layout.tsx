import { Suspense, type ReactNode } from "react";
import { AuthModalTrigger } from "@/components/auth/auth-modal-trigger";
import { EnquiryPopup } from "@/components/forms/enquiry-popup";
import { CookieNotice } from "@/components/layout/cookie-notice";
import { HeaderAuthActions } from "@/components/layout/header-auth-actions";
import { LoaderProvider } from "@/components/layout/loader-context";
import { PageLoader } from "@/components/layout/page-loader";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { buildAllowedInstruments } from "@/lib/schemas/contact";
import { getActiveMusicClasses } from "@/lib/supabase/queries";

function AuthSlotFallback() {
  return <AuthModalTrigger autoOpenWhenUnauthenticated={false} />;
}

async function EnquiryPopupSlot() {
  const classes = await getActiveMusicClasses();
  const instrumentOptions = buildAllowedInstruments(
    classes.map((item) => item.name),
  );

  return <EnquiryPopup instrumentOptions={instrumentOptions} />;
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
      <SiteFooter />
      <CookieNotice />
      <Suspense fallback={null}>
        <EnquiryPopupSlot />
      </Suspense>
    </LoaderProvider>
  );
}
