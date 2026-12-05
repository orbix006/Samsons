"use client";

import { useState, useTransition } from "react";
import { Check, Copy, Database, Save, ShieldCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { AdminPageHeader, ErrorBanner, StatusBadge } from "@/components/admin";
import { Button, Input } from "@/components/ui";
import { saveGeneralSettingsAction } from "@/lib/admin/actions";
import type { IntegrationStatusItem } from "@/lib/supabase/admin-queries";

export interface SettingsManagerProps {
  initialSettings: {
    academy_name: string;
    short_name: string;
    site_description: string;
    enquiry_popup_enabled: boolean;
  };
  adminProfile: {
    id: string;
    email: string | null;
    fullName: string | null;
  };
  integrations: IntegrationStatusItem[];
  migrationSql: string;
  initialError: string | null;
  schemaMissing: boolean;
  unconfigured: boolean;
}

export function SettingsManager({
  initialSettings,
  adminProfile,
  integrations,
  migrationSql,
  initialError,
  schemaMissing,
  unconfigured,
}: SettingsManagerProps) {
  const router = useRouter();
  const [formState, setFormState] = useState(initialSettings);
  const [copiedSql, setCopiedSql] = useState(false);
  const [isPending, startTransition] = useTransition();

  const handleSave = (event: React.FormEvent) => {
    event.preventDefault();
    startTransition(async () => {
      const result = await saveGeneralSettingsAction(formState);
      if (!result.ok) {
        toast.error(result.error ?? "Unable to save settings.");
        return;
      }
      toast.success(result.message ?? "Academy settings saved.");
      router.refresh();
    });
  };

  const handleCopySql = async () => {
    try {
      await navigator.clipboard.writeText(migrationSql);
      setCopiedSql(true);
      toast.success("SQL schema copied to clipboard.");
      window.setTimeout(() => setCopiedSql(false), 2500);
    } catch {
      toast.error("Unable to copy SQL automatically.");
    }
  };

  return (
    <div className="space-y-8">
      <AdminPageHeader
        eyebrow="Configuration · site_settings"
        title="Settings"
        description="Configure academy identity, automated enquiry popup visibility, and inspect connected Supabase services."
      />

      {initialError ? (
        <ErrorBanner message={initialError} schemaMissing={schemaMissing} />
      ) : null}

      <div className="grid grid-cols-1 gap-7 lg:grid-cols-12">
        <form
          onSubmit={handleSave}
          className="surface-card lg:col-span-7 p-6 space-y-5"
        >
          <h2 className="font-serif text-2xl font-semibold text-deep-navy">
            General Academy Settings
          </h2>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Academy Full Name"
              required
              value={formState.academy_name}
              onChange={(e) =>
                setFormState((prev) => ({
                  ...prev,
                  academy_name: e.target.value,
                }))
              }
            />
            <Input
              label="Short Brand Name"
              required
              value={formState.short_name}
              onChange={(e) =>
                setFormState((prev) => ({ ...prev, short_name: e.target.value }))
              }
            />
          </div>

          <div>
            <label
              htmlFor="site-description"
              className="mb-1.5 block text-sm font-medium text-deep-navy"
            >
              Website Meta Description
            </label>
            <textarea
              id="site-description"
              rows={3}
              required
              value={formState.site_description}
              onChange={(e) =>
                setFormState((prev) => ({
                  ...prev,
                  site_description: e.target.value,
                }))
              }
              className="w-full rounded-[10px] border border-sand bg-surface-elevated px-3.5 py-2.5 text-sm text-deep-navy focus:border-navy focus:outline-none"
            />
          </div>

          <div className="rounded-[12px] border border-sand bg-beige/40 p-4">
            <label className="flex cursor-pointer items-start gap-3">
              <input
                type="checkbox"
                checked={formState.enquiry_popup_enabled}
                onChange={(e) =>
                  setFormState((prev) => ({
                    ...prev,
                    enquiry_popup_enabled: e.target.checked,
                  }))
                }
                className="mt-1 h-4 w-4 accent-navy"
              />
              <span>
                <span className="block text-sm font-medium text-deep-navy">
                  Enable Automatic Enquiry Popup
                </span>
                <span className="block text-xs text-muted">
                  Controls whether unauthenticated public visitors see the timed
                  trial enquiry prompt.
                </span>
              </span>
            </label>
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
              Save Settings
            </Button>
          </div>
        </form>

        <div className="lg:col-span-5 space-y-6">
          <section className="surface-card p-6 space-y-3">
            <div className="flex items-center gap-2.5">
              <ShieldCheck aria-hidden="true" className="h-5 w-5 text-brown" />
              <h2 className="font-serif text-xl font-semibold text-deep-navy">
                Authenticated Admin Profile
              </h2>
            </div>

            <dl className="space-y-2 text-xs">
              <div className="flex justify-between gap-3 border-b border-sand/70 py-1.5">
                <dt className="text-muted">Name</dt>
                <dd className="font-medium text-deep-navy">
                  {adminProfile.fullName ?? "Not set"}
                </dd>
              </div>
              <div className="flex justify-between gap-3 border-b border-sand/70 py-1.5">
                <dt className="text-muted">Email</dt>
                <dd className="font-medium text-deep-navy break-all">
                  {adminProfile.email ?? "Unknown"}
                </dd>
              </div>
              <div className="flex justify-between gap-3 py-1.5">
                <dt className="text-muted">User UUID</dt>
                <dd className="font-mono text-[11px] text-muted truncate max-w-[200px]">
                  {adminProfile.id}
                </dd>
              </div>
            </dl>
          </section>

          <section className="surface-card p-6 space-y-3">
            <h2 className="font-serif text-xl font-semibold text-deep-navy">
              Environment Integrations
            </h2>
            <ul className="space-y-2.5">
              {integrations.map((item) => (
                <li
                  key={item.id}
                  className="flex items-start justify-between gap-3 rounded-[10px] border border-sand/80 bg-beige/35 p-3 text-xs"
                >
                  <div>
                    <p className="font-medium text-deep-navy">{item.label}</p>
                    <p className="mt-0.5 text-[11px] text-muted">{item.detail}</p>
                  </div>
                  <StatusBadge
                    tone={item.configured ? "configured" : "unconfigured"}
                    label={item.configured ? "Ready" : "Missing"}
                  />
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>

      {/* Non-destructive SQL Reference for existing Supabase Project */}
      <section id="database-schema" className="surface-card p-6 space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <Database aria-hidden="true" className="mt-1 h-5 w-5 text-brown" />
            <div>
              <h2 className="font-serif text-2xl font-semibold text-deep-navy">
                Additive Supabase Schema SQL
              </h2>
              <p className="text-xs text-muted">
                Safe idempotent migration (`001_admin_panel_schema.sql`) to add
                missing tables (`profiles`, `leads`, `testimonials`, `site_content`,
                `site_settings`, `is_admin()`) to your existing Supabase database
                without replacing existing records.
              </p>
            </div>
          </div>

          <Button
            type="button"
            variant="secondary"
            size="sm"
            leftIcon={
              copiedSql ? (
                <Check className="h-3.5 w-3.5 text-success" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )
            }
            onClick={handleCopySql}
          >
            {copiedSql ? "Copied SQL" : "Copy SQL"}
          </Button>
        </div>

        <pre className="max-h-72 overflow-auto rounded-[12px] border border-sand bg-beige/55 p-4 font-mono text-[11px] leading-relaxed text-deep-navy">
          {migrationSql}
        </pre>
      </section>
    </div>
  );
}
