import { redirect } from "next/navigation";
import { siteConfig } from "@/lib/config/site";

export default function AdminStudioRedirectPage() {
  redirect(`${siteConfig.routes.adminContent}?tab=studio`);
}
