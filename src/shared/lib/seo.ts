import type { Metadata } from "next";
import { defaultLocale, locales, type AppLocale } from "@/i18n/routing";

/** Public origin of the site; paths in metadata are resolved against it (`metadataBase`). */
export function getSiteUrl(): URL {
  return new URL(process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3001");
}

/**
 * canonical + hreflang for a page. `path` is the route without the locale prefix
 * ("/" for the home page, "/courses/js-basics" for a course).
 */
export function buildAlternates(
  path: string,
  locale: AppLocale,
): NonNullable<Metadata["alternates"]> {
  const href = (l: AppLocale) => (path === "/" ? `/${l}` : `/${l}${path}`);
  return {
    canonical: href(locale),
    languages: {
      ...Object.fromEntries(locales.map((l) => [l, href(l)])),
      "x-default": href(defaultLocale),
    },
  };
}

/** Plain-text excerpt for meta descriptions: markdown syntax stripped, cut on a word boundary. */
export function excerpt(markdown: string, max = 160): string {
  const text = markdown
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/^:::.*$/gm, " ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[#>*_`~|-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const lastSpace = cut.lastIndexOf(" ");
  return `${cut.slice(0, lastSpace > max * 0.6 ? lastSpace : max).trimEnd()}…`;
}
