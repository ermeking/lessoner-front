import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { cache } from "react";
import { defaultLocale, type AppLocale } from "@/i18n/routing";
import type { StaticPageSlug } from "./pages";

const PAGES_DIR = path.join(process.cwd(), "content", "pages");

export interface StaticPageContent {
  source: string;
  /** The page has no file in the requested language, so the Russian text is returned. */
  isFallback: boolean;
}

async function readPage(
  locale: AppLocale,
  slug: StaticPageSlug,
): Promise<string | null> {
  try {
    return await readFile(path.join(PAGES_DIR, locale, `${slug}.md`), "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw error;
  }
}

/**
 * Markdown of a static page. A page missing in the requested language falls back to Russian
 * (docs/DOMAIN-SHARED.md, section 3), the same rule as for lessons; the page then shows the
 * "translation in progress" banner.
 */
export const getStaticPage = cache(
  async (
    locale: AppLocale,
    slug: StaticPageSlug,
  ): Promise<StaticPageContent | null> => {
    const own = await readPage(locale, slug);
    if (own !== null) return { source: own, isFallback: false };
    if (locale === defaultLocale) return null;
    const fallback = await readPage(defaultLocale, slug);
    return fallback === null ? null : { source: fallback, isFallback: true };
  },
);
