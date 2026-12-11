"use client";

import { useState } from "react";
import {
  Building2,
  FolderOpen,
  History,
  Home,
  Images,
  Info,
  PanelBottom,
} from "lucide-react";
import { AdminPageHeader, ErrorBanner } from "@/components/admin";
import { ClassesStudioTab } from "@/components/admin/cms/classes-studio-tab";
import {
  AboutUsTab,
  FooterTab,
  HomepageTab,
  OurStoryTab,
} from "@/components/admin/cms/cms-editorial-tabs";
import { GalleryTab } from "@/components/admin/cms/gallery-tab";
import { MediaLibraryPanel } from "@/components/admin/cms/media-library-panel";
import type { AdminCmsWorkspaceData } from "@/lib/supabase/admin-queries";
import { cn } from "@/lib/utils/cn";

export type ContentManagerTabId =
  | "homepage"
  | "about"
  | "story"
  | "studio"
  | "gallery"
  | "footer"
  | "media";

export interface ContentManagerProps {
  workspace: AdminCmsWorkspaceData;
  defaultTab?: ContentManagerTabId;
}

const CMS_TABS: ReadonlyArray<{
  id: ContentManagerTabId;
  label: string;
  icon: typeof Home;
}> = [
  { id: "homepage", label: "Homepage", icon: Home },
  { id: "about", label: "About Us", icon: Info },
  { id: "story", label: "Our Story", icon: History },
  { id: "studio", label: "Classes & Studio", icon: Building2 },
  { id: "gallery", label: "Gallery & Videos", icon: Images },
  { id: "footer", label: "Footer", icon: PanelBottom },
  { id: "media", label: "Media Library", icon: FolderOpen },
] as const;

export function ContentManager({
  workspace,
  defaultTab = "homepage",
}: ContentManagerProps) {
  const [activeTab, setActiveTab] = useState<ContentManagerTabId>(defaultTab);

  return (
    <div className="space-y-7">
      <AdminPageHeader
        eyebrow="Website CMS · Supabase Content & Storage"
        title="Website Content Management"
        description="Edit homepage copy, About Us, Our Story milestones, Classes & Studio headings, Gallery & videos, Footer, and your Media Library with Draft, Publish, Unpublish, and live Preview controls."
      />

      {workspace.unconfigured ? (
        <ErrorBanner
          title="Backend Configuration Required"
          message="Website content storage is not connected on the server yet. Please contact your administrator to complete environment setup."
        />
      ) : null}

      {workspace.siteContentError ? (
        <ErrorBanner
          message={workspace.siteContentError}
          schemaMissing={workspace.siteContentSchemaMissing}
        />
      ) : null}

      {/* 6 CMS Categories + Centralized Media Library */}
      <div
        role="tablist"
        aria-label="Website content management categories"
        className="flex flex-wrap gap-2 border-b border-sand pb-3"
      >
        {CMS_TABS.map((tab) => {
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

      {activeTab === "homepage" ? (
        <HomepageTab
          record={workspace.sections.homepage}
          mediaLibrary={workspace.mediaLibrary}
          unconfigured={workspace.unconfigured}
          schemaMissing={workspace.siteContentSchemaMissing}
        />
      ) : activeTab === "about" ? (
        <AboutUsTab
          record={workspace.sections.about_us}
          mediaLibrary={workspace.mediaLibrary}
          unconfigured={workspace.unconfigured}
          schemaMissing={workspace.siteContentSchemaMissing}
        />
      ) : activeTab === "story" ? (
        <OurStoryTab
          record={workspace.sections.our_story}
          mediaLibrary={workspace.mediaLibrary}
          unconfigured={workspace.unconfigured}
          schemaMissing={workspace.siteContentSchemaMissing}
        />
      ) : activeTab === "studio" ? (
        <ClassesStudioTab
          record={workspace.sections.classes_studio}
          studioItems={workspace.studioItems}
          studioError={workspace.studioError}
          studioSchemaMissing={workspace.studioSchemaMissing}
          mediaLibrary={workspace.mediaLibrary}
          unconfigured={workspace.unconfigured}
          siteContentSchemaMissing={workspace.siteContentSchemaMissing}
        />
      ) : activeTab === "gallery" ? (
        <GalleryTab
          galleryItems={workspace.galleryItems}
          galleryError={workspace.galleryError}
          gallerySchemaMissing={workspace.gallerySchemaMissing}
          mediaLibrary={workspace.mediaLibrary}
          unconfigured={workspace.unconfigured}
        />
      ) : activeTab === "footer" ? (
        <FooterTab
          record={workspace.sections.footer}
          unconfigured={workspace.unconfigured}
          schemaMissing={workspace.siteContentSchemaMissing}
        />
      ) : (
        <MediaLibraryPanel
          mediaLibrary={workspace.mediaLibrary}
          mediaError={workspace.mediaError}
          mediaSchemaMissing={workspace.mediaSchemaMissing}
          unconfigured={workspace.unconfigured}
        />
      )}
    </div>
  );
}
