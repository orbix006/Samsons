import { redirect } from "next/navigation";
import { siteConfig } from "@/lib/config/site";

export default function AdminStudioRedirectPage() {
  redirect(`${siteConfig.routes.adminClassManagement}?tab=events`);
}
