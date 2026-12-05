import type { LucideIcon } from "lucide-react";
import {
  FileText,
  Inbox,
  LayoutDashboard,
  MapPin,
  Music2,
  Quote,
  Settings,
} from "lucide-react";
import { siteConfig } from "@/lib/config/site";

export interface AdminNavItem {
  id:
    | "dashboard"
    | "classes"
    | "testimonials"
    | "leads"
    | "content"
    | "contact"
    | "settings";
  label: string;
  href: string;
  description: string;
  icon: LucideIcon;
}

export const ADMIN_NAV_ITEMS: readonly AdminNavItem[] = [
  {
    id: "dashboard",
    label: "Dashboard",
    href: siteConfig.routes.admin,
    description: "Live metrics and recent activity",
    icon: LayoutDashboard,
  },
  {
    id: "classes",
    label: "Classes",
    href: siteConfig.routes.adminClasses,
    description: "Music programmes & curriculum",
    icon: Music2,
  },
  {
    id: "testimonials",
    label: "Testimonials",
    href: siteConfig.routes.adminTestimonials,
    description: "Student & parent reviews",
    icon: Quote,
  },
  {
    id: "leads",
    label: "Leads",
    href: siteConfig.routes.adminLeads,
    description: "Trial & admission enquiries",
    icon: Inbox,
  },
  {
    id: "content",
    label: "Website Content",
    href: siteConfig.routes.adminContent,
    description: "Studio spaces, story & copy",
    icon: FileText,
  },
  {
    id: "contact",
    label: "Contact Information",
    href: siteConfig.routes.adminContact,
    description: "Phone, WhatsApp, email & map",
    icon: MapPin,
  },
  {
    id: "settings",
    label: "Settings",
    href: siteConfig.routes.adminSettings,
    description: "Academy profile & setup status",
    icon: Settings,
  },
] as const;
