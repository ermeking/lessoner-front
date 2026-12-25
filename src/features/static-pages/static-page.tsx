import { getTranslations } from "next-intl/server";
import { TranslationPending } from "@/features/catalog/translation-pending";
import { Markdown } from "@/lib/markdown";
import type { StaticPageContent } from "./server";
import type { StaticPageSlug } from "./pages";

export async function StaticPage({
  slug,
  page,
}: {
  slug: StaticPageSlug;
  page: StaticPageContent;
}) {
  const t = await getTranslations("pages");

  return (
    <article className="mx-auto max-w-3xl px-4 py-6 md:py-10">
      <header className="space-y-3">
        <h1 className="text-3xl font-semibold tracking-tight text-balance md:text-4xl">
          {t(`${slug}.title`)}
        </h1>
        {page.isFallback && <TranslationPending />}
      </header>
      <div className="mt-6">
        <Markdown source={page.source} />
      </div>
    </article>
  );
}
