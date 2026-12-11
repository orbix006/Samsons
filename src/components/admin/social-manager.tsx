"use client";

import { useMemo, useState, useTransition } from "react";
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  MonitorPlay,
  Plus,
  Search,
  Share2,
  Trash2,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  AdminModal,
  AdminPageHeader,
  ConfirmDialog,
  EmptyState,
  ErrorBanner,
  StatCard,
  StatusBadge,
} from "@/components/admin";
import { Button, Input } from "@/components/ui";
import { SocialPlatformIcon } from "@/components/ui/social-platform-icon";
import {
  createSocialLinkAction,
  deleteSocialLinkAction,
  reorderSocialLinksAction,
  toggleSocialLinkActiveAction,
  updateSocialLinkAction,
} from "@/lib/admin/actions";
import {
  SOCIAL_PLATFORMS,
  type SocialPlatform,
} from "@/lib/schemas/admin";
import type { SocialLinkRow } from "@/lib/supabase/admin-queries";
import { formatDate } from "@/lib/utils/format";

export interface SocialManagerProps {
  initialLinks: SocialLinkRow[];
  initialError: string | null;
  schemaMissing: boolean;
  unconfigured: boolean;
}

interface SocialFormState {
  platform: SocialPlatform;
  label: string;
  handle: string;
  url: string;
  display_order: string;
  is_active: boolean;
}

const PLATFORM_LABELS: Record<SocialPlatform, string> = {
  instagram: "Instagram",
  youtube: "YouTube",
  facebook: "Facebook",
  linkedin: "LinkedIn",
  x: "X / Twitter",
  spotify: "Spotify",
  other: "Other Platform",
};

const EMPTY_FORM: SocialFormState = {
  platform: "instagram",
  label: "Instagram",
  handle: "",
  url: "",
  display_order: "0",
  is_active: true,
};

function normalizePlatform(raw: string): SocialPlatform {
  return SOCIAL_PLATFORMS.includes(raw as SocialPlatform)
    ? (raw as SocialPlatform)
    : "other";
}

export function SocialManager({
  initialLinks,
  initialError,
  schemaMissing,
  unconfigured,
}: SocialManagerProps) {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const [editingItem, setEditingItem] = useState<SocialLinkRow | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formState, setFormState] = useState<SocialFormState>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<SocialLinkRow | null>(null);
  const [isPending, startTransition] = useTransition();

  const totalCount = initialLinks.length;
  const activeCount = useMemo(
    () => initialLinks.filter((item) => item.is_active).length,
    [initialLinks],
  );
  const hiddenCount = totalCount - activeCount;

  const filteredLinks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return initialLinks;
    return initialLinks.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.platform.toLowerCase().includes(q) ||
        (item.handle ?? "").toLowerCase().includes(q) ||
        item.url.toLowerCase().includes(q),
    );
  }, [initialLinks, searchQuery]);

  const activePreviewChannels = useMemo(
    () => initialLinks.filter((item) => item.is_active),
    [initialLinks],
  );

  const openCreateModal = () => {
    setEditingItem(null);
    setFormState({
      ...EMPTY_FORM,
      display_order: String(initialLinks.length),
    });
    setFormError(null);
    setIsModalOpen(true);
  };

  const openEditModal = (item: SocialLinkRow) => {
    setEditingItem(item);
    setFormState({
      platform: normalizePlatform(item.platform),
      label: item.label,
      handle: item.handle ?? "",
      url: item.url,
      display_order: String(item.display_order ?? 0),
      is_active: item.is_active,
    });
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleSave = (event: React.FormEvent) => {
    event.preventDefault();
    setFormError(null);

    const payload = {
      platform: formState.platform,
      label: formState.label,
      handle: formState.handle,
      url: formState.url,
      display_order: Number(formState.display_order || 0),
      is_active: formState.is_active,
    };

    startTransition(async () => {
      const result = editingItem
        ? await updateSocialLinkAction(editingItem.id, payload)
        : await createSocialLinkAction(payload);

      if (!result.ok) {
        setFormError(result.error ?? "Unable to save social channel.");
        return;
      }

      toast.success(result.message ?? "Saved.");
      setIsModalOpen(false);
      router.refresh();
    });
  };

  const handleToggle = (item: SocialLinkRow) => {
    startTransition(async () => {
      const result = await toggleSocialLinkActiveAction(
        item.id,
        !item.is_active,
      );
      if (!result.ok) {
        toast.error(result.error ?? "Unable to update visibility.");
        return;
      }
      toast.success(result.message ?? "Updated.");
      router.refresh();
    });
  };

  const handleMoveOrder = (index: number, direction: -1 | 1) => {
    const swap = index + direction;
    if (swap < 0 || swap >= initialLinks.length) return;
    const reordered = [...initialLinks];
    [reordered[index], reordered[swap]] = [reordered[swap], reordered[index]];

    startTransition(async () => {
      const res = await reorderSocialLinksAction(
        reordered.map((row) => row.id),
      );
      if (!res.ok) {
        toast.error(res.error ?? "Unable to reorder social channels.");
        return;
      }
      toast.success(res.message ?? "Order updated.");
      router.refresh();
    });
  };

  const handleDelete = () => {
    if (!deleteTarget) return;
    startTransition(async () => {
      const result = await deleteSocialLinkAction(deleteTarget.id);
      if (!result.ok) {
        toast.error(result.error ?? "Unable to delete social channel.");
        return;
      }
      toast.success(result.message ?? "Deleted.");
      setDeleteTarget(null);
      router.refresh();
    });
  };

  return (
    <div className="space-y-7">
      <AdminPageHeader
        eyebrow="Channels · social_links"
        title="Social Media Management"
        description="Manage Samson Music Academy's official social media links, icons, visibility status, and display order across Header, Footer, and Contact."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              leftIcon={<MonitorPlay className="h-4 w-4" />}
              onClick={() => setIsPreviewOpen(true)}
            >
              Preview Links
            </Button>
            <Button
              type="button"
              variant="primary"
              size="sm"
              disabled={unconfigured || schemaMissing}
              leftIcon={<Plus className="h-4 w-4" />}
              onClick={openCreateModal}
            >
              Add Social Channel
            </Button>
          </div>
        }
      />

      {initialError ? (
        <ErrorBanner message={initialError} schemaMissing={schemaMissing} />
      ) : null}

      <section aria-label="Social media summary metrics">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
          <StatCard
            label="Total Channels"
            value={unconfigured || schemaMissing ? null : totalCount}
            sublabel="Configured social profiles"
            icon={Share2}
          />
          <StatCard
            label="Enabled Profiles"
            value={unconfigured || schemaMissing ? null : activeCount}
            sublabel="Visible in Header, Footer & Contact"
            icon={CheckCircle2}
          />
          <StatCard
            label="Disabled / Hidden"
            value={unconfigured || schemaMissing ? null : hiddenCount}
            sublabel="Paused from public display"
            icon={EyeOff}
          />
        </div>
      </section>

      <div className="w-full sm:max-w-xs">
        <Input
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search platform, handle, URL..."
          aria-label="Search social media channels"
          leftIcon={<Search className="h-4 w-4" />}
        />
      </div>

      {filteredLinks.length === 0 ? (
        <EmptyState
          icon={Share2}
          title={
            initialLinks.length === 0
              ? "No social channels stored yet"
              : "No matching social channels"
          }
          description={
            initialLinks.length === 0
              ? "Add verified academy profiles (Instagram, YouTube, Facebook, LinkedIn, etc.) to publish icons across the Samson website."
              : "Try another search phrase to locate a social profile."
          }
          action={
            initialLinks.length === 0 && !unconfigured && !schemaMissing ? (
              <Button
                type="button"
                variant="primary"
                size="sm"
                leftIcon={<Plus className="h-4 w-4" />}
                onClick={openCreateModal}
              >
                Add First Channel
              </Button>
            ) : null
          }
        />
      ) : (
        <div className="surface-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[800px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-sand bg-beige/45 text-[11px] font-semibold uppercase tracking-[0.14em] text-brown">
                  <th className="px-4 py-3.5">Platform &amp; Icon</th>
                  <th className="px-4 py-3.5">Label &amp; Handle</th>
                  <th className="px-4 py-3.5">Profile URL</th>
                  <th className="px-4 py-3.5">Order</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5">Updated</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sand/70">
                {filteredLinks.map((item) => {
                  const fullIndex = initialLinks.findIndex(
                    (row) => row.id === item.id,
                  );

                  return (
                    <tr key={item.id} className="hover:bg-beige/30">
                      <td className="px-4 py-4 font-medium text-deep-navy">
                        <div className="flex items-center gap-2.5">
                          <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-sand bg-beige/70 text-brown">
                            <SocialPlatformIcon
                              platform={item.platform}
                              className="h-4 w-4"
                            />
                          </span>
                          <span>
                            {PLATFORM_LABELS[normalizePlatform(item.platform)]}
                          </span>
                        </div>
                      </td>

                      <td className="px-4 py-4 text-xs">
                        <p className="font-medium text-deep-navy">
                          {item.label}
                        </p>
                        {item.handle ? (
                          <p className="text-muted">{item.handle}</p>
                        ) : null}
                      </td>

                      <td className="px-4 py-4 text-xs">
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-brown underline-offset-2 hover:text-navy hover:underline break-all"
                        >
                          <span className="max-w-[240px] truncate">
                            {item.url}
                          </span>
                          <ExternalLink
                            aria-hidden="true"
                            className="h-3 w-3 shrink-0"
                          />
                        </a>
                      </td>

                      <td className="px-4 py-4 text-xs text-muted">
                        <div className="flex items-center gap-1">
                          <span className="w-5 font-medium text-deep-navy">
                            {item.display_order}
                          </span>
                          {!searchQuery.trim() ? (
                            <>
                              <button
                                type="button"
                                disabled={fullIndex <= 0 || isPending}
                                onClick={() => handleMoveOrder(fullIndex, -1)}
                                aria-label={`Move ${item.label} up`}
                                className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded border border-sand bg-surface-elevated text-deep-navy hover:bg-beige disabled:opacity-35"
                              >
                                <ArrowUp aria-hidden="true" className="h-3 w-3" />
                              </button>
                              <button
                                type="button"
                                disabled={
                                  fullIndex === -1 ||
                                  fullIndex >= initialLinks.length - 1 ||
                                  isPending
                                }
                                onClick={() => handleMoveOrder(fullIndex, 1)}
                                aria-label={`Move ${item.label} down`}
                                className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded border border-sand bg-surface-elevated text-deep-navy hover:bg-beige disabled:opacity-35"
                              >
                                <ArrowDown
                                  aria-hidden="true"
                                  className="h-3 w-3"
                                />
                              </button>
                            </>
                          ) : null}
                        </div>
                      </td>

                      <td className="px-4 py-4">
                        <StatusBadge
                          tone={item.is_active ? "active" : "inactive"}
                          label={item.is_active ? "Enabled" : "Disabled"}
                        />
                      </td>

                      <td className="px-4 py-4 text-xs text-muted whitespace-nowrap">
                        {formatDate(item.updated_at || item.created_at)}
                      </td>

                      <td className="px-4 py-4">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() => handleToggle(item)}
                            title={
                              item.is_active ? "Disable link" : "Enable link"
                            }
                            aria-label={
                              item.is_active
                                ? `Disable ${item.label}`
                                : `Enable ${item.label}`
                            }
                            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[8px] border border-sand bg-surface-elevated text-deep-navy hover:bg-beige"
                          >
                            {item.is_active ? (
                              <EyeOff aria-hidden="true" className="h-3.5 w-3.5" />
                            ) : (
                              <Eye aria-hidden="true" className="h-3.5 w-3.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() => openEditModal(item)}
                            aria-label={`Edit ${item.label}`}
                            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[8px] border border-sand bg-surface-elevated text-deep-navy hover:bg-beige"
                          >
                            <Edit3 aria-hidden="true" className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() => setDeleteTarget(item)}
                            aria-label={`Delete ${item.label}`}
                            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[8px] border border-sand bg-surface-elevated text-error hover:bg-error/10"
                          >
                            <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add / Edit Modal */}
      <AdminModal
        isOpen={isModalOpen}
        onClose={() => !isPending && setIsModalOpen(false)}
        title={
          editingItem
            ? `Edit "${editingItem.label}"`
            : "Add Social Media Channel"
        }
      >
        <form onSubmit={handleSave} className="space-y-4">
          {formError ? (
            <ErrorBanner title="Validation Error" message={formError} />
          ) : null}

          <div className="flex items-center gap-3 rounded-[12px] border border-sand bg-beige/40 p-3.5">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-tan/55 bg-surface-elevated text-brown">
              <SocialPlatformIcon
                platform={formState.platform}
                className="h-4 w-4"
              />
            </span>
            <div className="text-xs">
              <p className="font-semibold text-deep-navy">
                Icon Preview: {PLATFORM_LABELS[formState.platform]}
              </p>
              <p className="text-muted">
                Matched icon renders automatically in Header, Footer &amp; Contact.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="social-platform"
                className="mb-1.5 block text-sm font-medium text-deep-navy"
              >
                Platform
              </label>
              <select
                id="social-platform"
                value={formState.platform}
                onChange={(e) => {
                  const nextPlatform = e.target.value as SocialPlatform;
                  setFormState((prev) => ({
                    ...prev,
                    platform: nextPlatform,
                    label:
                      !editingItem &&
                      (!prev.label ||
                        Object.values(PLATFORM_LABELS).includes(prev.label))
                        ? PLATFORM_LABELS[nextPlatform]
                        : prev.label,
                  }));
                }}
                className="w-full rounded-[10px] border border-sand bg-surface-elevated px-3.5 py-2.5 text-sm text-deep-navy focus:border-navy focus:outline-none"
              >
                {SOCIAL_PLATFORMS.map((plat) => (
                  <option key={plat} value={plat}>
                    {PLATFORM_LABELS[plat]}
                  </option>
                ))}
              </select>
            </div>

            <Input
              label="Platform Display Name"
              required
              value={formState.label}
              onChange={(e) =>
                setFormState((prev) => ({ ...prev, label: e.target.value }))
              }
              placeholder="e.g., Instagram"
            />
          </div>

          <Input
            label="Handle / Username (Optional)"
            value={formState.handle}
            onChange={(e) =>
              setFormState((prev) => ({ ...prev, handle: e.target.value }))
            }
            placeholder="e.g., @samsonsmusicacademy"
          />

          <Input
            label="Profile URL"
            type="url"
            required
            value={formState.url}
            onChange={(e) =>
              setFormState((prev) => ({ ...prev, url: e.target.value }))
            }
            placeholder="https://www.instagram.com/samsonsmusicacademy/"
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Display Order"
              type="number"
              min={0}
              max={999}
              value={formState.display_order}
              onChange={(e) =>
                setFormState((prev) => ({
                  ...prev,
                  display_order: e.target.value,
                }))
              }
            />
            <div className="flex items-end pb-2">
              <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm font-medium text-deep-navy">
                <input
                  type="checkbox"
                  checked={formState.is_active}
                  onChange={(e) =>
                    setFormState((prev) => ({
                      ...prev,
                      is_active: e.target.checked,
                    }))
                  }
                  className="h-4 w-4 accent-navy"
                />
                <span>Enable on public website</span>
              </label>
            </div>
          </div>

          <div className="flex justify-end gap-2.5 border-t border-sand pt-4">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={isPending}
              onClick={() => setIsModalOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm" isLoading={isPending}>
              {editingItem ? "Save Changes" : "Add Channel"}
            </Button>
          </div>
        </form>
      </AdminModal>

      {/* Public Website Social Bar Preview Modal */}
      <AdminModal
        isOpen={isPreviewOpen}
        onClose={() => setIsPreviewOpen(false)}
        title="Public Social Media Preview"
        description="Shows enabled channels ordered by display_order as rendered across the public Samson website."
      >
        <div className="space-y-4">
          {activePreviewChannels.length === 0 ? (
            <EmptyState
              icon={Share2}
              title="No active social links"
              description="Enable at least one social media profile to display social icons publicly."
            />
          ) : (
            <div className="rounded-[14px] border border-sand academy-surface-footer p-6 space-y-5">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-brown">
                  Header / Footer Social Icon Strip
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-3">
                  {activePreviewChannels.map((channel) => (
                    <a
                      key={channel.id}
                      href={channel.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      title={channel.label}
                      className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-tan/45 bg-surface-elevated text-brown transition-colors hover:border-tan hover:bg-tan hover:text-[#0C1629]"
                    >
                      <SocialPlatformIcon
                        platform={channel.platform}
                        className="h-4 w-4"
                      />
                    </a>
                  ))}
                </div>
              </div>

              <div className="border-t border-sand pt-4">
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-brown">
                  Footer / Contact Directory Labels
                </p>
                <ul className="mt-2.5 space-y-2 text-xs">
                  {activePreviewChannels.map((channel) => (
                    <li
                      key={`dir-${channel.id}`}
                      className="flex items-center justify-between gap-2 text-deep-navy"
                    >
                      <span className="font-medium">{channel.label}</span>
                      <span className="truncate text-muted max-w-[220px]">
                        {channel.handle || channel.url}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </div>
      </AdminModal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title={`Remove "${deleteTarget?.label ?? ""}"?`}
        description="This permanently deletes the social channel record from Supabase. Disable it instead if you want to temporarily pause it."
        confirmLabel="Remove Channel"
        isLoading={isPending}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
