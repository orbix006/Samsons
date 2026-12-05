"use client";

import { usePathname } from "next/navigation";
import { siteConfig } from "@/lib/config/site";
import { buildWhatsAppUrl } from "@/lib/utils/format";

function WhatsAppIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M16.004 3.2c-7.058 0-12.8 5.741-12.8 12.8 0 2.256.59 4.458 1.71 6.4L3.1 29.02l6.786-1.78A12.74 12.74 0 0 0 16.004 28.8c7.058 0 12.8-5.741 12.8-12.8S23.062 3.2 16.004 3.2Zm0 23.438a10.6 10.6 0 0 1-5.406-1.48l-.388-.23-4.027 1.057 1.074-3.926-.253-.403a10.61 10.61 0 0 1-1.624-5.656c0-5.868 4.773-10.64 10.624-10.64 2.838 0 5.507 1.106 7.515 3.115a10.568 10.568 0 0 1 3.11 7.525c0 5.868-4.773 10.638-10.625 10.638Zm5.826-7.968c-.32-.16-1.89-.932-2.183-1.038-.293-.107-.506-.16-.72.16-.213.32-.826 1.038-1.013 1.252-.186.214-.373.24-.693.08-.32-.16-1.35-.498-2.572-1.588-.95-.847-1.592-1.894-1.778-2.214-.187-.32-.02-.493.14-.652.144-.143.32-.373.48-.56.16-.186.213-.32.32-.533.106-.213.053-.4-.027-.56-.08-.16-.72-1.732-.986-2.371-.26-.624-.524-.54-.72-.55l-.613-.01c-.213 0-.56.08-.853.4-.293.32-1.12 1.092-1.12 2.664s1.146 3.09 1.306 3.304c.16.213 2.256 3.443 5.465 4.828.763.33 1.36.526 1.825.674.766.244 1.464.21 2.016.127.615-.092 1.89-.773 2.156-1.519.266-.746.266-1.385.186-1.519-.08-.133-.293-.213-.613-.373Z" />
    </svg>
  );
}

export interface FloatingWhatsAppProps {
  whatsappNumber?: string;
  phone?: string;
  greeting?: string;
}

/**
 * Fixed bottom-right WhatsApp click-to-chat button rendered globally across
 * every public page when a real academy WhatsApp/contact phone number is configured.
 */
export function FloatingWhatsApp({
  whatsappNumber,
  phone,
  greeting,
}: FloatingWhatsAppProps = {}) {
  const pathname = usePathname();
  if (pathname?.startsWith("/admin")) {
    return null;
  }

  const configuredNumber =
    whatsappNumber?.trim() ||
    phone?.trim() ||
    siteConfig.contact.whatsappNumber ||
    siteConfig.contact.phone;
  const whatsappUrl = buildWhatsAppUrl(
    configuredNumber,
    greeting?.trim() || siteConfig.contact.whatsappGreeting,
  );

  if (!whatsappUrl) {
    return null;
  }

  return (
    <div className="pointer-events-none fixed bottom-[calc(20px+env(safe-area-inset-bottom,0px))] right-[calc(16px+env(safe-area-inset-right,0px))] z-[45] sm:bottom-[calc(24px+env(safe-area-inset-bottom,0px))] sm:right-[calc(24px+env(safe-area-inset-right,0px))]">
      <a
        href={whatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat with Samson Music Academy on WhatsApp"
        className="group pointer-events-auto relative inline-flex h-[54px] w-[54px] items-center justify-center rounded-full bg-[#25D366] text-white ring-1 ring-white/25 shadow-[0_10px_24px_-6px_rgba(37,211,102,0.52),0_4px_12px_-2px_rgba(12,22,41,0.28)] transition-all duration-200 ease-out motion-reduce:transition-none hover:scale-105 hover:shadow-[0_14px_28px_-4px_rgba(37,211,102,0.62),0_6px_14px_-2px_rgba(12,22,41,0.3)] active:scale-95 motion-reduce:hover:scale-100 motion-reduce:active:scale-100 focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-navy sm:h-[60px] sm:w-[60px]"
      >
        <span
          role="tooltip"
          className="pointer-events-none invisible absolute right-[calc(100%+12px)] top-1/2 hidden -translate-y-1/2 translate-x-1 whitespace-nowrap rounded-[10px] border border-tan/45 bg-[#0C1629] px-3 py-1.5 font-sans text-xs font-medium text-[#FAF6EE] opacity-0 shadow-elevated transition-all duration-200 motion-reduce:transition-none sm:block group-hover:visible group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:visible group-focus-visible:translate-x-0 group-focus-visible:opacity-100"
        >
          Chat with us on WhatsApp
        </span>

        <WhatsAppIcon className="h-[26px] w-[26px] sm:h-[30px] sm:w-[30px]" />
      </a>
    </div>
  );
}