"use client";

import { useRef, useState, useTransition } from "react";
import {
  Check,
  Copy,
  Database,
  KeyRound,
  Lock,
  LogOut,
  RefreshCw,
  Save,
  Settings2,
  ShieldAlert,
  ShieldCheck,
  Upload,
  User,
  X,
} from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  AdminPageHeader,
  ConfirmDialog,
  ErrorBanner,
  StatusBadge,
} from "@/components/admin";
import { AcademyLogo } from "@/components/auth/academy-logo";
import { Button, Input, PasswordInput } from "@/components/ui";
import { saveGeneralSettingsAction } from "@/lib/admin/actions";
import {
  adminLogoutAction,
  changeAdminPasswordAction,
  revokeOtherSessionsAction,
  signOutAllSessionsAction,
  updateAdminProfileAction,
} from "@/lib/auth/actions";
import type { IntegrationStatusItem } from "@/lib/supabase/admin-queries";
import { cn } from "@/lib/utils/cn";
import { formatDate } from "@/lib/utils/format";

export interface SettingsManagerProps {
  initialSettings: {
    academy_name: string;
    short_name: string;
    site_description: string;
    logo_url: string;
    enquiry_popup_enabled: boolean;
  };
  adminProfile: {
    id: string;
    email: string | null;
    fullName: string | null;
    avatarUrl: string | null;
    lastSignInAt: string | null;
  };
  integrations: IntegrationStatusItem[];
  migrationSql: string;
  initialError: string | null;
  schemaMissing: boolean;
  unconfigured: boolean;
}

type SettingsTabId = "profile" | "security" | "general";

function isNextImageConfiguredSrc(src: string): boolean {
  if (src.startsWith("/")) return !src.startsWith("//");
  return src.includes(".supabase.co/storage/v1/object/public/");
}

async function uploadSettingsImage(
  file: File,
  folder: "avatars" | "branding",
): Promise<string> {
  const allowed = new Set([
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/avif",
  ]);
  if (!allowed.has(file.type)) {
    throw new Error("Please choose a JPG, PNG, WebP, or AVIF image.");
  }
  if (file.size <= 0 || file.size > 5 * 1024 * 1024) {
    throw new Error("Image must be under 5 MB.");
  }

  const body = new FormData();
  body.append("file", file);
  body.append("folder", folder);

  const response = await fetch("/api/admin/upload", {
    method: "POST",
    body,
  });

  const payload = (await response.json().catch(() => null)) as {
    url?: string;
    error?: string;
  } | null;

  if (response.status === 401) {
    throw new Error("Your session has expired. Please sign in again.");
  }

  if (!response.ok || !payload?.url) {
    throw new Error(
      payload?.error ??
      "Unable to upload this file. Please check the file and try again.",
    );
  }

  return payload.url;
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
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);

  const [activeTab, setActiveTab] = useState<SettingsTabId>("profile");

  // 1. Admin Profile State
  const [profileName, setProfileName] = useState(
    adminProfile.fullName ?? "",
  );
  const [profileEmail, setProfileEmail] = useState(adminProfile.email ?? "");
  const [profileAvatarUrl, setProfileAvatarUrl] = useState(
    adminProfile.avatarUrl ?? "",
  );
  const [profileError, setProfileError] = useState<string | null>(null);
  const [isAvatarUploading, setIsAvatarUploading] = useState(false);

  // 2. Security / Password & Session State
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [logoutDialogMode, setLogoutDialogMode] = useState<
    "current" | "global" | null
  >(null);

  // 3. General Website Settings State
  const [generalState, setGeneralState] = useState(initialSettings);
  const [generalError, setGeneralError] = useState<string | null>(null);
  const [isLogoUploading, setIsLogoUploading] = useState(false);
  const [copiedSql, setCopiedSql] = useState(false);

  const [isPending, startTransition] = useTransition();

  const initials = (profileName || profileEmail || "A")
    .trim()
    .slice(0, 2)
    .toUpperCase();

  const handleUploadAvatar = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setProfileError(null);
    setIsAvatarUploading(true);
    try {
      const url = await uploadSettingsImage(file, "avatars");
      setProfileAvatarUrl(url);
      toast.success("Profile photo uploaded. Click Save Profile to apply.");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Upload failed.";
      setProfileError(msg);
      toast.error(msg);
    } finally {
      setIsAvatarUploading(false);
    }
  };

  const handleSaveProfile = (event: React.FormEvent) => {
    event.preventDefault();
    setProfileError(null);
    startTransition(async () => {
      const res = await updateAdminProfileAction({
        full_name: profileName,
        email: profileEmail,
        avatar_url: profileAvatarUrl,
      });
      if (!res.ok) {
        setProfileError(res.error ?? "Unable to update profile.");
        toast.error(res.error ?? "Unable to update profile.");
        return;
      }
      toast.success(res.message ?? "Administrator profile updated.");
      router.refresh();
    });
  };

  const handleChangePassword = (event: React.FormEvent) => {
    event.preventDefault();
    setPasswordError(null);
    startTransition(async () => {
      const res = await changeAdminPasswordAction({
        current_password: currentPassword,
        new_password: newPassword,
        confirm_password: confirmPassword,
      });
      if (!res.ok) {
        setPasswordError(res.error ?? "Unable to update password.");
        toast.error(res.error ?? "Unable to update password.");
        return;
      }
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      toast.success(res.message ?? "Password changed successfully.");
    });
  };

  const handleRevokeOtherSessions = () => {
    startTransition(async () => {
      const res = await revokeOtherSessionsAction();
      if (!res.ok) {
        toast.error(res.error ?? "Unable to revoke other sessions.");
        return;
      }
      toast.success(res.message ?? "Other sessions signed out.");
    });
  };

  const handleConfirmLogout = () => {
    const mode = logoutDialogMode;
    setLogoutDialogMode(null);
    startTransition(async () => {
      if (mode === "global") {
        await signOutAllSessionsAction();
      } else {
        await adminLogoutAction();
      }
    });
  };

  const handleUploadLogo = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setGeneralError(null);
    setIsLogoUploading(true);
    try {
      const url = await uploadSettingsImage(file, "branding");
      setGeneralState((prev) => ({ ...prev, logo_url: url }));
      toast.success("Website logo uploaded. Click Save Website Settings to apply.");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Upload failed.";
      setGeneralError(msg);
      toast.error(msg);
    } finally {
      setIsLogoUploading(false);
    }
  };

  const handleSaveGeneral = (event: React.FormEvent) => {
    event.preventDefault();
    setGeneralError(null);
    startTransition(async () => {
      const result = await saveGeneralSettingsAction(generalState);
      if (!result.ok) {
        setGeneralError(result.error ?? "Unable to save website settings.");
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

  const tabs: ReadonlyArray<{
    id: SettingsTabId;
    label: string;
    icon: typeof User;
  }> = [
    { id: "profile", label: "Admin Profile", icon: User },
    { id: "security", label: "Security & Sessions", icon: KeyRound },
    { id: "general", label: "General Settings", icon: Settings2 },
  ] as const;

  return (
    <div className="space-y-7">
      <AdminPageHeader
        eyebrow="Administration · Security & Configuration"
        title="Settings"
        description="Manage your administrator profile, Supabase Auth password and active sessions, website name & logo, and connected backend services."
      />

      {initialError ? (
        <ErrorBanner message={initialError} schemaMissing={schemaMissing} />
      ) : null}

      <div
        role="tablist"
        aria-label="Settings sections"
        className="flex flex-wrap gap-2 border-b border-sand pb-3"
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-xs font-medium transition-colors",
                active
                  ? "bg-navy text-cream shadow-soft"
                  : "border border-sand bg-surface-elevated text-deep-navy hover:bg-beige",
              )}
            >
              <Icon aria-hidden="true" className="h-3.5 w-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* 1. ADMIN PROFILE TAB */}
      {activeTab === "profile" ? (
        <div className="grid grid-cols-1 gap-7 lg:grid-cols-12">
          <form
            onSubmit={handleSaveProfile}
            className="surface-card lg:col-span-7 p-6 space-y-5"
          >
            <div>
              <h2 className="font-serif text-2xl font-semibold text-deep-navy">
                Administrator Profile
              </h2>
              <p className="text-xs text-muted">
                Update your display name, email address, and administrator profile portrait stored in Supabase.
              </p>
            </div>

            {profileError ? (
              <ErrorBanner title="Profile Update Error" message={profileError} />
            ) : null}

            <div className="rounded-[12px] border border-sand bg-beige/35 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3.5">
                  {profileAvatarUrl ? (
                    <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-full border border-tan/55 bg-cream">
                      <Image
                        src={profileAvatarUrl}
                        alt={profileName || "Administrator"}
                        fill
                        unoptimized={!isNextImageConfiguredSrc(profileAvatarUrl)}
                        sizes="64px"
                        className="object-cover"
                      />
                    </div>
                  ) : (
                    <span className="inline-flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-navy text-lg font-semibold text-cream">
                      {initials}
                    </span>
                  )}

                  <div className="text-xs">
                    <p className="font-semibold text-deep-navy">Profile Image</p>
                    <p className="text-muted">
                      JPG, PNG, WebP or AVIF up to 5 MB.
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <input
                    ref={avatarInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/avif"
                    onChange={(e) => void handleUploadAvatar(e)}
                    className="hidden"
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    isLoading={isAvatarUploading}
                    leftIcon={
                      profileAvatarUrl ? (
                        <RefreshCw className="h-3.5 w-3.5" />
                      ) : (
                        <Upload className="h-3.5 w-3.5" />
                      )
                    }
                    onClick={() => avatarInputRef.current?.click()}
                  >
                    {profileAvatarUrl ? "Replace Photo" : "Upload Photo"}
                  </Button>

                  {profileAvatarUrl ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setProfileAvatarUrl("")}
                      className="text-error hover:bg-error/10"
                    >
                      <X aria-hidden="true" className="h-3.5 w-3.5" />
                      <span>Remove</span>
                    </Button>
                  ) : null}
                </div>
              </div>

              <Input
                label="Or Profile Image URL"
                value={profileAvatarUrl}
                onChange={(e) => setProfileAvatarUrl(e.target.value)}
                placeholder="https://... or /images/..."
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                label="Administrator Name"
                required
                value={profileName}
                onChange={(e) => setProfileName(e.target.value)}
                placeholder="Enter full name"
              />
              <Input
                label="Email Address"
                type="email"
                required
                value={profileEmail}
                onChange={(e) => setProfileEmail(e.target.value)}
                placeholder="Enter administrator email"
              />
            </div>

            <div className="flex justify-end border-t border-sand pt-4">
              <Button
                type="submit"
                variant="primary"
                size="sm"
                disabled={unconfigured || isAvatarUploading}
                isLoading={isPending}
                leftIcon={<Save className="h-4 w-4" />}
              >
                Save Profile Changes
              </Button>
            </div>
          </form>

          <aside className="lg:col-span-5 space-y-5">
            <section className="surface-card p-6 space-y-4">
              <div className="flex items-center gap-2.5">
                <ShieldCheck aria-hidden="true" className="h-5 w-5 text-brown" />
                <h2 className="font-serif text-xl font-semibold text-deep-navy">
                  Verified Identity
                </h2>
              </div>

              <dl className="space-y-2 text-xs">
                <div className="flex justify-between gap-3 border-b border-sand/70 py-1.5">
                  <dt className="text-muted">Role</dt>
                  <dd>
                    <StatusBadge tone="configured" label="Verified Admin" />
                  </dd>
                </div>
                <div className="flex justify-between gap-3 border-b border-sand/70 py-1.5">
                  <dt className="text-muted">Name</dt>
                  <dd className="font-medium text-deep-navy">
                    {profileName || "Not set"}
                  </dd>
                </div>
                <div className="flex justify-between gap-3 border-b border-sand/70 py-1.5">
                  <dt className="text-muted">Email</dt>
                  <dd className="font-medium text-deep-navy break-all">
                    {profileEmail || "Unknown"}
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
          </aside>
        </div>
      ) : null}

      {/* 2. SECURITY & SESSIONS TAB */}
      {activeTab === "security" ? (
        <div className="grid grid-cols-1 gap-7 lg:grid-cols-12">
          <form
            onSubmit={handleChangePassword}
            className="surface-card lg:col-span-6 p-6 space-y-5"
          >
            <div className="flex items-center gap-2.5">
              <KeyRound aria-hidden="true" className="h-5 w-5 text-brown" />
              <div>
                <h2 className="font-serif text-2xl font-semibold text-deep-navy">
                  Change Password
                </h2>
                <p className="text-xs text-muted">
                  Re-authenticates your current password before updating credentials via Supabase Auth.
                </p>
              </div>
            </div>

            {passwordError ? (
              <ErrorBanner title="Password Update Failed" message={passwordError} />
            ) : null}

            <PasswordInput
              label="Current Password"
              required
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
            />

            <PasswordInput
              label="New Password"
              required
              autoComplete="new-password"
              hint="Minimum 8 characters including letters and at least one number."
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />

            <PasswordInput
              label="Confirm New Password"
              required
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />

            <div className="flex justify-end border-t border-sand pt-4">
              <Button
                type="submit"
                variant="primary"
                size="sm"
                disabled={unconfigured}
                isLoading={isPending}
                leftIcon={<Lock className="h-4 w-4" />}
              >
                Update Password
              </Button>
            </div>
          </form>

          <div className="lg:col-span-6 space-y-6">
            <section className="surface-card p-6 space-y-4">
              <div className="flex items-center gap-2.5">
                <ShieldAlert aria-hidden="true" className="h-5 w-5 text-brown" />
                <h2 className="font-serif text-xl font-semibold text-deep-navy">
                  Session Management
                </h2>
              </div>

              <dl className="space-y-2 text-xs">
                <div className="flex justify-between gap-3 border-b border-sand/70 py-1.5">
                  <dt className="text-muted">Access Control</dt>
                  <dd className="font-medium text-deep-navy">
                    Server-enforced RLS &amp; Admin RBAC
                  </dd>
                </div>
                <div className="flex justify-between gap-3 border-b border-sand/70 py-1.5">
                  <dt className="text-muted">Protected Scope</dt>
                  <dd className="font-medium text-deep-navy">
                    All `/admin/*` &amp; `/api/admin/*` routes
                  </dd>
                </div>
                <div className="flex justify-between gap-3 py-1.5">
                  <dt className="text-muted">Last Sign-In</dt>
                  <dd className="font-medium text-deep-navy">
                    {adminProfile.lastSignInAt
                      ? formatDate(adminProfile.lastSignInAt)
                      : "Active session"}
                  </dd>
                </div>
              </dl>

              <div className="flex flex-wrap gap-2.5 border-t border-sand pt-4">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={unconfigured}
                  isLoading={isPending}
                  onClick={handleRevokeOtherSessions}
                >
                  Revoke Other Sessions
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  isLoading={isPending}
                  leftIcon={<LogOut className="h-3.5 w-3.5" />}
                  onClick={() => setLogoutDialogMode("current")}
                >
                  Sign Out
                </Button>

                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  isLoading={isPending}
                  onClick={() => setLogoutDialogMode("global")}
                  className="text-error hover:bg-error/10"
                >
                  Sign Out Everywhere
                </Button>
              </div>
            </section>

            <section className="surface-card p-6 space-y-3">
              <h2 className="font-serif text-xl font-semibold text-deep-navy">
                Security &amp; Service Posture
              </h2>
              <ul className="space-y-2.5">
                {integrations.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-start justify-between gap-3 rounded-[10px] border border-sand/80 bg-beige/35 p-3 text-xs"
                  >
                    <div>
                      <p className="font-medium text-deep-navy">{item.label}</p>
                      <p className="mt-0.5 text-[11px] text-muted">
                        {item.detail}
                      </p>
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
      ) : null}

      {/* 3. GENERAL WEBSITE SETTINGS TAB */}
      {activeTab === "general" ? (
        <div className="space-y-7">
          <div className="grid grid-cols-1 gap-7 lg:grid-cols-12">
            <form
              onSubmit={handleSaveGeneral}
              className="surface-card lg:col-span-7 p-6 space-y-5"
            >
              <h2 className="font-serif text-2xl font-semibold text-deep-navy">
                General Website Settings
              </h2>

              {generalError ? (
                <ErrorBanner title="Settings Error" message={generalError} />
              ) : null}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input
                  label="Website Full Name"
                  required
                  value={generalState.academy_name}
                  onChange={(e) =>
                    setGeneralState((prev) => ({
                      ...prev,
                      academy_name: e.target.value,
                    }))
                  }
                />
                <Input
                  label="Short Brand Name"
                  required
                  value={generalState.short_name}
                  onChange={(e) =>
                    setGeneralState((prev) => ({
                      ...prev,
                      short_name: e.target.value,
                    }))
                  }
                />
              </div>

              <div className="rounded-[12px] border border-sand bg-beige/35 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-deep-navy">
                      Website Logo
                    </p>
                    <p className="text-xs text-muted">
                      Displayed across public Header, Footer, and Admin Navbar when set.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      ref={logoInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/avif"
                      onChange={(e) => void handleUploadLogo(e)}
                      className="hidden"
                    />
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      isLoading={isLogoUploading}
                      leftIcon={<Upload className="h-3.5 w-3.5" />}
                      onClick={() => logoInputRef.current?.click()}
                    >
                      {generalState.logo_url ? "Replace Logo" : "Upload Logo"}
                    </Button>
                    {generalState.logo_url ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          setGeneralState((prev) => ({ ...prev, logo_url: "" }))
                        }
                        className="text-error hover:bg-error/10"
                      >
                        Reset to Default
                      </Button>
                    ) : null}
                  </div>
                </div>

                <div className="rounded-[10px] border border-sand bg-cream px-4 py-3">
                  <AcademyLogo
                    tone="auto"
                    variant="primary"
                    asLink={false}
                    customLogoSrc={generalState.logo_url || null}
                    customAlt={generalState.academy_name}
                  />
                </div>

                <Input
                  label="Or Logo Image URL"
                  value={generalState.logo_url}
                  onChange={(e) =>
                    setGeneralState((prev) => ({
                      ...prev,
                      logo_url: e.target.value,
                    }))
                  }
                  placeholder="Leave empty to use default Samson conservatory wordmark"
                />
              </div>

              <div>
                <label
                  htmlFor="site-description"
                  className="mb-1.5 block text-sm font-medium text-deep-navy"
                >
                  Website Description
                </label>
                <textarea
                  id="site-description"
                  rows={3}
                  required
                  value={generalState.site_description}
                  onChange={(e) =>
                    setGeneralState((prev) => ({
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
                    checked={generalState.enquiry_popup_enabled}
                    onChange={(e) =>
                      setGeneralState((prev) => ({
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
                      Controls whether public visitors see the timed trial enquiry popup.
                    </span>
                  </span>
                </label>
              </div>

              <div className="flex justify-end border-t border-sand pt-4">
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  disabled={unconfigured || schemaMissing || isLogoUploading}
                  isLoading={isPending}
                  leftIcon={<Save className="h-4 w-4" />}
                >
                  Save Website Settings
                </Button>
              </div>
            </form>

            {/* SQL Reference */}
            <section
              id="database-schema"
              className="surface-card lg:col-span-5 p-6 space-y-4"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2.5">
                  <Database aria-hidden="true" className="mt-0.5 h-5 w-5 text-brown shrink-0" />
                  <div>
                    <h2 className="font-serif text-xl font-semibold text-deep-navy">
                      Base Supabase SQL Schema
                    </h2>
                    <p className="text-xs text-muted">
                      Non-destructive core setup (`001_admin_panel_schema.sql`). See `supabase/migrations/` for all 001–011 files.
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
                  {copiedSql ? "Copied" : "Copy"}
                </Button>
              </div>

              <pre className="max-h-96 overflow-auto rounded-[12px] border border-sand bg-beige/55 p-4 font-mono text-[11px] leading-relaxed text-deep-navy">
                {migrationSql}
              </pre>
            </section>
          </div>
        </div>
      ) : null}

      <ConfirmDialog
        isOpen={logoutDialogMode !== null}
        title={
          logoutDialogMode === "global"
            ? "Sign out across all devices?"
            : "Sign out of Admin Panel?"
        }
        description={
          logoutDialogMode === "global"
            ? "This immediately invalidates all active sessions for your administrator account and redirects you to /admin/login."
            : "Your current administrator session will end and you will be redirected to /admin/login."
        }
        confirmLabel={
          logoutDialogMode === "global" ? "Sign Out Everywhere" : "Log Out"
        }
        tone={logoutDialogMode === "global" ? "danger" : "default"}
        isLoading={isPending}
        onConfirm={handleConfirmLogout}
        onCancel={() => setLogoutDialogMode(null)}
      />
    </div>
  );
}
