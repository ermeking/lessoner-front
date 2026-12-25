import type { MetadataRoute } from "next";
import { catalogGetSitemap } from "@/gen/clients";
import { STATIC_PAGES } from "@/features/static-pages/pages";
import { locales, type AppLocale } from "@/i18n/routing";
import { buildAlternates, getSiteUrl } from "@/shared/lib/seo";

// Built on request: the build has no API to read the content from. The API answer is cached for an hour.
export const dynamic = "force-dynamic";

// One entry per page and language, each with hreflang alternates. The paths come from the API
// (published content only; for paid courses only the lessons a guest can read).
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { data } = await catalogGetSitemap({ next: { revalidate: 3600 } });
  const origin = getSiteUrl().origin;

  const paths = [
    "/",
    "/tracks",
    ...STATIC_PAGES.map((slug) => `/${slug}`),
    ...data.tracks.map((slug) => `/tracks/${slug}`),
    ...data.courses.flatMap((course) => [
      `/courses/${course.slug}`,
      ...course.lessons.map((lesson) => `/courses/${course.slug}/${lesson}`),
    ]),
  ];

  const absolute = (path: string) => `${origin}${path}`;

  return paths.flatMap((path) =>
    locales.map((locale: AppLocale) => {
      const alternates = buildAlternates(path, locale);
      return {
        url: absolute(alternates.canonical as string),
        alternates: {
          languages: Object.fromEntries(
            Object.entries(alternates.languages ?? {}).map(([lang, href]) => [
              lang,
              absolute(href as string),
            ]),
          ),
        },
      };
    }),
  );
}
