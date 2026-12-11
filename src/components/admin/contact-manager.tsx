"use client";

import { useState, useTransition } from "react";
import {
  Clock,
  ExternalLink,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Save,
  Trash2,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  AdminPageHeader,
  ConfirmDialog,
  ErrorBanner,
  StatusBadge,
} from "@/components/admin";
import { Button, Input } from "@/components/ui";
import { saveContactSettingsAction } from "@/lib/admin/actions";
import { siteConfig, type AcademyBranchLocation } from "@/lib/config/site";
import { buildTelHref, buildWhatsAppUrl, sanitizeHttpUrl } from "@/lib/utils/format";

export interface ContactFormState {
  phone: string;
  alt_phone: string;
  email: string;
  address: string;
  operating_hours: string;
  whatsapp_number: string;
  whatsapp_greeting: string;
  instagram_url: string;
  maps_url: string;
  branches: AcademyBranchLocation[];
}

export interface ContactManagerProps {
  initialContact: ContactFormState;
  hasDbSettings: boolean;
  initialError: string | null;
  schemaMissing: boolean;
  unconfigured: boolean;
}

const EMPTY_CONTACT: ContactFormState = {
  phone: "",
  alt_phone: "",
  email: "",
  address: "",
  operating_hours: "",
  whatsapp_number: "",
  whatsapp_greeting: "",
  instagram_url: "",
  maps_url: "",
  branches: [...siteConfig.contact.branches],
};

function ClearFieldButton({
  label,
  value,
  onClear,
}: {
  label: string;
  value: string;
  onClear: () => void;
}) {
  if (!value.trim()) return null;
  return (
    <button
      type="button"
      onClick={onClear}
      aria-label={`Clear ${label}`}
      className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-medium text-error hover:underline"
    >
      <X aria-hidden="true" className="h-3 w-3" />
      <span>Clear</span>
    </button>
  );
}

export function ContactManager({
  initialContact,
  hasDbSettings,
  initialError,
  schemaMissing,
  unconfigured,
}: ContactManagerProps) {
  const router = useRouter();
  const [formState, setFormState] = useState<ContactFormState>(initialContact);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [clearAllOpen, setClearAllOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const whatsappPreview = buildWhatsAppUrl(formState.whatsapp_number);
  const telPreview = buildTelHref(formState.phone);
  const altTelPreview = buildTelHref(formState.alt_phone);

  const updateBranchField = (
    index: number,
    field: "name" | "location" | "mapsUrl",
    value: string,
  ) => {
    setFormState((prev) => ({
      ...prev,
      branches: prev.branches.map((branch, idx) =>
        idx === index
          ? {
              ...branch,
              [field]: value,
              ...(field === "mapsUrl"
                ? { isSearchFallback: value.includes("/maps/search/") }
                : {}),
            }
          : branch,
      ),
    }));
  };

  const persistContact = (nextState: ContactFormState, successMessage: string) => {
    setSaveError(null);
    startTransition(async () => {
      const result = await saveContactSettingsAction(nextState);
      if (!result.ok) {
        setSaveError(result.error ?? "Unable to save contact information.");
        toast.error(result.error ?? "Unable to save contact information.");
        return;
      }

      toast.success(successMessage);
      router.refresh();
    });
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    persistContact(formState, "Contact details saved to Supabase.");
  };

  const handleClearAllConfirmed = () => {
    setFormState(EMPTY_CONTACT);
    setClearAllOpen(false);
    persistContact(EMPTY_CONTACT, "All contact details cleared from Supabase.");
  };

  return (
    <div className="space-y-7">
      <AdminPageHeader
        eyebrow="Channels · site_settings"
        title="Contact Information"
        description="Manage Samson's Music Academy's official phone numbers, WhatsApp channel, branch locations, Google Maps links, Instagram URL, and optional details."
        actions={
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={unconfigured || schemaMissing || isPending}
            leftIcon={<Trash2 className="h-4 w-4 text-error" />}
            onClick={() => setClearAllOpen(true)}
            className="text-error hover:bg-error/10"
          >
            Clear All Fields
          </Button>
        }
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
              : "Using initial environment configuration (save below to store in Supabase)"}
          </strong>
        </span>
        <StatusBadge
          tone={hasDbSettings ? "active" : "inactive"}
          label={hasDbSettings ? "Database Synced" : "Not Yet Saved"}
        />
      </div>

      <form
        onSubmit={handleSubmit}
        className="grid grid-cols-1 gap-7 lg:grid-cols-12"
      >
        <section className="surface-card lg:col-span-8 p-6 space-y-5">
          <h2 className="font-serif text-2xl font-semibold text-deep-navy">
            Official Contact Details
          </h2>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-deep-navy">
                  Official Email Address
                </span>
                <ClearFieldButton
                  label="Official Email"
                  value={formState.email}
                  onClear={() =>
                    setFormState((prev) => ({ ...prev, email: "" }))
                  }
                />
              </div>
              <Input
                type="email"
                aria-label="Official Email Address"
                value={formState.email}
                onChange={(e) =>
                  setFormState((prev) => ({ ...prev, email: e.target.value }))
                }
                placeholder="Enter verified email (optional)"
              />
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-deep-navy">
                  Primary Contact Number
                </span>
                <ClearFieldButton
                  label="Primary Contact Number"
                  value={formState.phone}
                  onClear={() =>
                    setFormState((prev) => ({ ...prev, phone: "" }))
                  }
                />
              </div>
              <Input
                aria-label="Primary Contact Number"
                value={formState.phone}
                onChange={(e) =>
                  setFormState((prev) => ({ ...prev, phone: e.target.value }))
                }
                placeholder="+91 97661 69639"
              />
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-deep-navy">
                  Additional Contact Number
                </span>
                <ClearFieldButton
                  label="Additional Contact Number"
                  value={formState.alt_phone}
                  onClear={() =>
                    setFormState((prev) => ({ ...prev, alt_phone: "" }))
                  }
                />
              </div>
              <Input
                aria-label="Additional Contact Number"
                value={formState.alt_phone}
                onChange={(e) =>
                  setFormState((prev) => ({
                    ...prev,
                    alt_phone: e.target.value,
                  }))
                }
                placeholder="+91 93566 30452"
              />
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-deep-navy">
                  Business Operating Hours
                </span>
                <ClearFieldButton
                  label="Operating Hours"
                  value={formState.operating_hours}
                  onClear={() =>
                    setFormState((prev) => ({ ...prev, operating_hours: "" }))
                  }
                />
              </div>
              <Input
                aria-label="Business Operating Hours"
                value={formState.operating_hours}
                onChange={(e) =>
                  setFormState((prev) => ({
                    ...prev,
                    operating_hours: e.target.value,
                  }))
                }
                placeholder="Tue – Sun · 9:30 AM – 8:00 PM"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label
                htmlFor="studio-address"
                className="text-sm font-medium text-deep-navy"
              >
                Business Address
              </label>
              <ClearFieldButton
                label="Business Address"
                value={formState.address}
                onClear={() =>
                  setFormState((prev) => ({ ...prev, address: "" }))
                }
              />
            </div>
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
              WhatsApp, Maps &amp; Direct Links
            </h3>

            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-deep-navy">
                  WhatsApp Number (with country code, digits only)
                </span>
                <ClearFieldButton
                  label="WhatsApp Number"
                  value={formState.whatsapp_number}
                  onClear={() =>
                    setFormState((prev) => ({ ...prev, whatsapp_number: "" }))
                  }
                />
              </div>
              <Input
                aria-label="WhatsApp Business Number"
                hint="Powers both the floating WhatsApp button and footer/contact quick-chat links."
                value={formState.whatsapp_number}
                onChange={(e) =>
                  setFormState((prev) => ({
                    ...prev,
                    whatsapp_number: e.target.value,
                  }))
                }
                placeholder="91XXXXXXXXXX"
              />
            </div>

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
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-deep-navy">
                    Google Maps Link
                  </span>
                  <ClearFieldButton
                    label="Google Maps Link"
                    value={formState.maps_url}
                    onClear={() =>
                      setFormState((prev) => ({ ...prev, maps_url: "" }))
                    }
                  />
                </div>
                <Input
                  type="url"
                  aria-label="Google Maps Link"
                  value={formState.maps_url}
                  onChange={(e) =>
                    setFormState((prev) => ({
                      ...prev,
                      maps_url: e.target.value,
                    }))
                  }
                  placeholder="https://maps.google.com/..."
                />
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-deep-navy">
                    Fallback Instagram URL
                  </span>
                  <ClearFieldButton
                    label="Instagram URL"
                    value={formState.instagram_url}
                    onClear={() =>
                      setFormState((prev) => ({ ...prev, instagram_url: "" }))
                    }
                  />
                </div>
                <Input
                  type="url"
                  aria-label="Fallback Instagram URL"
                  value={formState.instagram_url}
                  onChange={(e) =>
                    setFormState((prev) => ({
                      ...prev,
                      instagram_url: e.target.value,
                    }))
                  }
                  placeholder="https://www.instagram.com/samsonsmusicacademy/"
                />
              </div>
            </div>
          </div>

          <div className="border-t border-sand pt-5 space-y-4">
            <div className="space-y-1">
              <h3 className="font-serif text-xl font-semibold text-deep-navy">
                Academy Branch Locations (Google Maps)
              </h3>
              <p className="text-xs text-muted">
                Update each branch display location and verified Google Maps
                place/share link.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {formState.branches.map((branch, index) => (
                <div
                  key={branch.id}
                  className="space-y-3 rounded-[12px] border border-sand bg-beige/40 p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold uppercase tracking-[0.14em] text-brown">
                      Branch {index + 1}
                    </span>
                    {branch.isSearchFallback ? (
                      <span className="rounded-full border border-tan/50 bg-tan/15 px-2.5 py-0.5 text-[10px] font-medium text-deep-navy">
                        Search Link · Verify Place URL
                      </span>
                    ) : (
                      <StatusBadge tone="active" label="Verified URL" />
                    )}
                  </div>

                  <Input
                    label="Branch Name"
                    value={branch.name}
                    onChange={(e) =>
                      updateBranchField(index, "name", e.target.value)
                    }
                    placeholder="Branch Name"
                  />

                  <Input
                    label="Location Label"
                    value={branch.location}
                    onChange={(e) =>
                      updateBranchField(index, "location", e.target.value)
                    }
                    placeholder="Area, City, State"
                  />

                  <Input
                    type="url"
                    label="Google Maps URL"
                    value={branch.mapsUrl}
                    onChange={(e) =>
                      updateBranchField(index, "mapsUrl", e.target.value)
                    }
                    placeholder="https://maps.app.goo.gl/..."
                  />
                </div>
              ))}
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

        {/* Live Website Preview */}
        <aside className="lg:col-span-4 space-y-5">
          <div className="surface-card p-6 space-y-4">
            <h2 className="font-serif text-xl font-semibold text-deep-navy">
              Live Contact Preview
            </h2>
            <p className="text-xs text-muted">
              Displayed across the Samson Contact section, Footer, and Mobile Menu.
            </p>

            <ul className="space-y-3 text-xs">
              <li className="flex items-start gap-2.5">
                <Phone aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 text-brown shrink-0" />
                <div>
                  <p className="font-semibold text-deep-navy">
                    {telPreview ? formState.phone : "No primary phone set"}
                  </p>
                  {altTelPreview ? (
                    <p className="text-muted">Alt: {formState.alt_phone}</p>
                  ) : null}
                </div>
              </li>

              <li className="flex items-start gap-2.5">
                <Mail aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 text-brown shrink-0" />
                <p className="break-all text-deep-navy">
                  {formState.email.trim() || "No official email set"}
                </p>
              </li>

              <li className="flex items-start gap-2.5">
                <MapPin aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 text-brown shrink-0" />
                <div className="space-y-2">
                  {formState.branches.map((branch) => {
                    const branchUrl = sanitizeHttpUrl(branch.mapsUrl);
                    return (
                      <div key={branch.id} className="space-y-0.5">
                        <p className="font-semibold text-deep-navy">
                          {branch.name}
                        </p>
                        <p className="text-muted">{branch.location}</p>
                        {branchUrl ? (
                          <a
                            href={branchUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-medium text-brown hover:underline"
                          >
                            <span>Get Directions</span>
                            <ExternalLink aria-hidden="true" className="h-3 w-3" />
                          </a>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              </li>

              <li className="flex items-start gap-2.5">
                <Clock aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 text-brown shrink-0" />
                <p className="text-deep-navy">
                  {formState.operating_hours.trim() || "No operating hours set"}
                </p>
              </li>
            </ul>
          </div>

          <div className="surface-card p-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#25D366]/15 text-[#25D366]">
                <MessageCircle aria-hidden="true" className="h-4 w-4" />
              </span>
              <h2 className="font-serif text-xl font-semibold text-deep-navy">
                WhatsApp Floating Button
              </h2>
            </div>

            {whatsappPreview ? (
              <div className="space-y-3 text-xs">
                <StatusBadge tone="configured" label="Active on Website" />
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
                  least 8 digits) to enable the floating WhatsApp button.
                </p>
              </div>
            )}
          </div>
        </aside>
      </form>

      <ConfirmDialog
        isOpen={clearAllOpen}
        title="Clear all contact information?"
        description="This removes phone numbers, email, WhatsApp number, address, Google Maps URL, and operating hours from Supabase `site_settings` and hides them on the public website."
        confirmLabel="Clear Contact Details"
        isLoading={isPending}
        onConfirm={handleClearAllConfirmed}
        onCancel={() => setClearAllOpen(false)}
      />
    </div>
  );
}
