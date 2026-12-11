import { redirect } from "next/navigation";
import { siteConfig } from "@/lib/config/site";

export default function LegacyPublicPortfolioRedirectPage() {
  redirect(siteConfig.routes.classesShowcase);
}
