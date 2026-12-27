"use client";

import { useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { useAdminContentGetTree } from "@/gen/hooks";
import { QueryState } from "@/features/admin/query-state";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { fieldClass } from "@/shared/ui/input";
import { cn } from "@/shared/lib/utils";
import { LANGUAGES, reviewQueue, translationHref } from "./entities";

/** Translations with the REVIEW status. The language filter is in the address. */
export function ReviewQueue() {
  const t = useTranslations("admin");
  const tree = useAdminContentGetTree();
  const router = useRouter();
  const pathname = usePathname();
  const lang = useSearchParams().get("lang") ?? "";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">
          {t("review.title")}
        </h1>
        <label className="flex items-center gap-2 text-sm">
          {t("review.language")}
          <select
            className={cn(fieldClass, "w-auto")}
            value={lang}
            onChange={(event) =>
              router.replace(
                event.target.value
                  ? { pathname, query: { lang: event.target.value } }
                  : pathname,
              )
            }
          >
            <option value="">{t("review.all")}</option>
            {LANGUAGES.map((locale) => (
              <option key={locale} value={locale}>
                {locale.toUpperCase()}
              </option>
            ))}
          </select>
        </label>
      </div>
      <QueryState query={tree}>
        {(data) => {
          const items = reviewQueue(data).filter(
            (item) => !lang || item.locale === lang,
          );
          if (items.length === 0)
            return <p className="text-muted-foreground">{t("review.empty")}</p>;
          return (
            <ul className="border-border divide-border divide-y rounded-lg border">
              {items.map(({ node, locale }) => (
                <li key={`${node.entity}-${node.id}-${locale}`}>
                  <Link
                    href={translationHref(node, locale)}
                    className="hover:bg-muted flex min-h-14 items-center gap-3 px-4 py-2"
                  >
                    <span className="bg-secondary rounded px-2 py-1 text-xs font-medium uppercase">
                      {locale}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-medium">
                        {node.title ?? node.slug}
                      </span>
                      <span className="text-muted-foreground block text-sm">
                        {[
                          t(`entity.${node.entity}`),
                          ...node.path.map((item) => item.title ?? item.slug),
                        ].join(" · ")}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          );
        }}
      </QueryState>
    </div>
  );
}
