import { Suspense } from "react";
import type { Metadata } from "next";
import { Cormorant_Garamond, Inter } from "next/font/google";
import { FloatingWhatsApp } from "@/components/layout/floating-whatsapp";
import { ThemeProvider } from "@/components/layout/theme-provider";
import { ToastProvider } from "@/components/ui/toast-provider";
import { siteConfig, THEME_STORAGE_KEY } from "@/lib/config/site";
import { getPublicSiteSettings } from "@/lib/supabase/queries";
import "./globals.css";

const THEME_INIT_SCRIPT = `(function(){try{var k=${JSON.stringify(THEME_STORAGE_KEY)};var s=window.localStorage.getItem(k);var t=(s==='dark'||s==='light')?s:(window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');document.documentElement.setAttribute('data-theme',t);document.documentElement.style.colorScheme=t;}catch(e){}})();`;

const cormorantGaramond = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const DEFAULT_SOCIAL_IMAGE = "/images/hero/hero-piano.jpg";

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: `${siteConfig.name} | Classical & Contemporary Music Classes`,
  description: siteConfig.description,
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: siteConfig.logo.icon.svgSrc, type: "image/svg+xml" },
      { url: siteConfig.logo.icon.src, sizes: "512x512", type: "image/png" },
    ],
    apple: [
      { url: siteConfig.logo.icon.src, sizes: "512x512", type: "image/png" },
    ],
  },
  openGraph: {
    type: "website",
    locale: "en_IN",
    siteName: siteConfig.name,
    title: `${siteConfig.name} | Classical & Contemporary Music Classes`,
    description: siteConfig.description,
    url: "/",
    images: [
      {
        url: DEFAULT_SOCIAL_IMAGE,
        width: 1200,
        height: 630,
        alt: `${siteConfig.name} — Music Classes & Studio`,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${siteConfig.name} | Classical & Contemporary Music Classes`,
    description: siteConfig.description,
    images: [DEFAULT_SOCIAL_IMAGE],
  },
};

async function WhatsAppSlot() {
  const settings = await getPublicSiteSettings();
  return (
    <FloatingWhatsApp
      whatsappNumber={settings.whatsappNumber}
      phone={settings.phone}
      greeting={settings.whatsappGreeting}
    />
  );
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${cormorantGaramond.variable} ${inter.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-full flex flex-col bg-cream text-deep-navy font-sans selection:bg-sand/70 selection:text-deep-navy">
        <ThemeProvider>
          {children}
          <Suspense fallback={<FloatingWhatsApp />}>
            <WhatsAppSlot />
          </Suspense>
          <ToastProvider />
        </ThemeProvider>
      </body>
    </html>
  );
}
