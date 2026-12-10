import type { MetadataRoute } from "next";
import { locales } from "@/i18n/routing";
import { getSiteUrl } from "@/shared/lib/seo";

// Closed for crawlers: the admin panel, the student cabinet and the dev pages (docs/ARCHITECTURE-FRONTEND.md, section 13).
const PRIVATE = ["admin", "dashboard", "profile", "dev"];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: PRIVATE.flatMap((segment) => [
        `/${segment}`,
        ...locales.map((l) => `/${l}/${segment}`),
      ]),
    },
    sitemap: `${getSiteUrl().origin}/sitemap.xml`,
  };
}
