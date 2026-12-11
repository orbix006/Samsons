import type { LucideIcon } from "lucide-react";
import {
  Inbox,
  LayoutDashboard,
  Music2,
  Quote,
} from "lucide-react";
import { siteConfig } from "@/lib/config/site";

export interface AdminNavItem {
  id: "dashboard" | "classes" | "testimonials" | "leads";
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
    description: "Website analytics, visitors & new leads",
    icon: LayoutDashboard,
  },
  {
    id: "classes",
    label: "Class Management",
    href: siteConfig.routes.adminClasses,
    description: "Courses, images, descriptions & instruments",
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
] as const;
