import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { STATIC_PAGES } from "@/features/static-pages/pages";

export async function Footer() {
  const t = await getTranslations("common");
  const tn = await getTranslations("nav");
  const tp = await getTranslations("pages");
  const year = new Date().getFullYear();

  return (
    <footer className="border-line border-t">
      <div className="text-muted-foreground mx-auto flex max-w-6xl flex-col gap-3 px-4 py-6 text-sm md:flex-row md:items-end md:justify-between">
        <nav aria-label={tn("footerLabel")}>
          <ul className="-mx-2 flex flex-wrap gap-x-1">
            {STATIC_PAGES.map((slug) => (
              <li key={slug}>
                {/* No prefetch: on a 404 from the catch-all route, Next 16.3.5 re-requests prefetched
                    prerendered pages in an endless loop (production build only). */}
                <Link
                  href={`/${slug}`}
                  prefetch={false}
                  className="hover:text-foreground flex min-h-11 items-center px-2 underline-offset-4 hover:underline"
                >
                  {tp(`${slug}.title`)}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex flex-col gap-1 font-mono text-xs md:text-right">
          <p>{t("tagline")}</p>
          <p>{t("footerCopyright", { year })}</p>
        </div>
      </div>
    </footer>
  );
}
