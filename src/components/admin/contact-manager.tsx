"use client";

import { useState, useTransition } from "react";
import { ExternalLink, MessageCircle, Save } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { AdminPageHeader, ErrorBanner, StatusBadge } from "@/components/admin";
import { Button, Input } from "@/components/ui";
import { saveContactSettingsAction } from "@/lib/admin/actions";
import { buildWhatsAppUrl } from "@/lib/utils/format";

export interface ContactManagerProps {
  initialContact: {
    phone: string;
    email: string;
    address: string;
    whatsapp_number: string;
    whatsapp_greeting: string;
    instagram_url: string;
    maps_url: string;
  };
  hasDbSettings: boolean;
  initialError: string | null;
  schemaMissing: boolean;
  unconfigured: boolean;
}

export function ContactManager({
  initialContact,
  hasDbSettings,
  initialError,
  schemaMissing,
  unconfigured,
}: ContactManagerProps) {
  const router = useRouter();
  const [formState, setFormState] = useState(initialContact);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const whatsappPreview = buildWhatsAppUrl(
    formState.whatsapp_number || formState.phone,
    formState.whatsapp_greeting ||
      "Hi! I came across your website and would like to know more about your services.",
  );

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    setSaveError(null);

    startTransition(async () => {
      const result = await saveContactSettingsAction(formState);
      if (!result.ok) {
        setSaveError(result.error ?? "Unable to save contact information.");
        toast.error(result.error ?? "Unable to save contact information.");
        return;
      }

      toast.success(result.message ?? "Contact details updated.");
      router.refresh();
    });
  };

  return (
    <div className="space-y-7">
      <AdminPageHeader
        eyebrow="Channels · site_settings"
        title="Contact Information"
        description="Manage public phone, studio address, WhatsApp quick-chat number, Instagram, and Google Maps links."
      />

      {initialError ? (
        <ErrorBanner message={initialError} schemaMissing={schemaMissing} />
      ) : null}

      {saveError ? <ErrorBanner title="Save Failed" message={saveError} /> : null}

      <div className="flex items-center justify-between rounded-[12px] border border-sand bg-beige/45 px-4 py-3 text-xs">
        <span className="text-muted">
          Active configuration:{" "}
          <strong className="text-deep-navy">
            {hasDbSettings
              ? "Loaded from Supabase site_settings"
              : "Using environment defaults (save below to store in Supabase)"}
          </strong>
        </span>
        <StatusBadge
          tone={hasDbSettings ? "active" : "inactive"}
          label={hasDbSettings ? "Database Synced" : "Env Fallback"}
        />
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-7 lg:grid-cols-12">
        <section className="surface-card lg:col-span-8 p-6 space-y-5">
          <h2 className="font-serif text-2xl font-semibold text-deep-navy">
            Academy Contact Details
          </h2>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Primary Phone"
              value={formState.phone}
              onChange={(e) =>
                setFormState((prev) => ({ ...prev, phone: e.target.value }))
              }
              placeholder="+91 98765 43210"
            />
            <Input
              label="Public Email"
              type="email"
              value={formState.email}
              onChange={(e) =>
                setFormState((prev) => ({ ...prev, email: e.target.value }))
              }
              placeholder="admissions@samsonmusic.com"
            />
          </div>

          <div>
            <label
              htmlFor="studio-address"
              className="mb-1.5 block text-sm font-medium text-deep-navy"
            >
              Studio Address
            </label>
            <textarea
              id="studio-address"
              rows={3}
              value={formState.address}
              onChange={(e) =>
                setFormState((prev) => ({ ...prev, address: e.target.value }))
              }
              placeholder="Enter physical conservatory street address, city, and pincode"
              className="w-full rounded-[10px] border border-sand bg-surface-elevated px-3.5 py-2.5 text-sm text-deep-navy placeholder:text-muted/85 focus:border-navy focus:outline-none"
            />
          </div>

          <div className="border-t border-sand pt-5 space-y-4">
            <h3 className="font-serif text-xl font-semibold text-deep-navy">
              WhatsApp Floating Button &amp; Social Links
            </h3>

            <Input
              label="WhatsApp Business Number (with country code, digits only)"
              hint="Example: 919876543210 — populates https://wa.me/919876543210 across the website."
              value={formState.whatsapp_number}
              onChange={(e) =>
                setFormState((prev) => ({
                  ...prev,
                  whatsapp_number: e.target.value,
                }))
              }
              placeholder="91XXXXXXXXXX"
            />

            <div>
              <label
                htmlFor="whatsapp-greeting"
                className="mb-1.5 block text-sm font-medium text-deep-navy"
              >
                Pre-filled WhatsApp Greeting
              </label>
              <textarea
                id="whatsapp-greeting"
                rows={2}
                value={formState.whatsapp_greeting}
                onChange={(e) =>
                  setFormState((prev) => ({
                    ...prev,
                    whatsapp_greeting: e.target.value,
                  }))
                }
                className="w-full rounded-[10px] border border-sand bg-surface-elevated px-3.5 py-2.5 text-sm text-deep-navy focus:border-navy focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                label="Instagram URL"
                type="url"
                value={formState.instagram_url}
                onChange={(e) =>
                  setFormState((prev) => ({
                    ...prev,
                    instagram_url: e.target.value,
                  }))
                }
                placeholder="https://instagram.com/..."
              />
              <Input
                label="Google Maps URL"
                type="url"
                value={formState.maps_url}
                onChange={(e) =>
                  setFormState((prev) => ({ ...prev, maps_url: e.target.value }))
                }
                placeholder="https://maps.google.com/..."
              />
            </div>
          </div>

          <div className="flex justify-end border-t border-sand pt-4">
            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={unconfigured || schemaMissing}
              isLoading={isPending}
              leftIcon={<Save className="h-4 w-4" />}
            >
              Save Contact Information
            </Button>
          </div>
        </section>

        <aside className="lg:col-span-4 space-y-5">
          <div className="surface-card p-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#25D366]/15 text-[#25D366]">
                <MessageCircle aria-hidden="true" className="h-4 w-4" />
              </span>
              <h2 className="font-serif text-xl font-semibold text-deep-navy">
                WhatsApp Link Preview
              </h2>
            </div>

            {whatsappPreview ? (
              <div className="space-y-3 text-xs">
                <StatusBadge tone="configured" label="Visible on Website" />
                <p className="break-all rounded-[10px] border border-sand bg-beige/50 p-3 font-mono text-[11px] text-deep-navy">
                  {whatsappPreview}
                </p>
                <a
                  href={whatsappPreview}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 font-medium text-brown hover:text-navy"
                >
                  <span>Test WhatsApp Link</span>
                  <ExternalLink aria-hidden="true" className="h-3.5 w-3.5" />
                </a>
              </div>
            ) : (
              <div className="space-y-2 text-xs text-muted">
                <StatusBadge tone="inactive" label="Currently Hidden" />
                <p>
                  Enter a valid WhatsApp or phone number with country code (at
                  least 8 digits) to enable the floating WhatsApp button on all
                  public pages.
                </p>
              </div>
            )}
          </div>
        </aside>
      </form>
    </div>
  );
}
