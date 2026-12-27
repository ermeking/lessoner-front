import { useTranslations } from "next-intl";
import type { TranslationStatusKey } from "@/gen/types";
import { Link } from "@/i18n/navigation";
import { cn } from "@/shared/lib/utils";
import { LANGUAGES, translationHref, type TreeNode } from "./entities";

type Status = TranslationStatusKey | null;

const COLORS: Record<TranslationStatusKey | "NONE", string> = {
  NONE: "border-border text-muted-foreground border-dashed",
  DRAFT: "border-border bg-muted text-foreground",
  REVIEW: "border-warning/50 bg-warning/15 text-warning",
  PUBLISHED: "border-success/50 bg-success/15 text-success",
};

const base =
  "inline-flex items-center justify-center rounded-md border px-2 text-xs font-medium";

export function StatusBadge({ status }: { status: Status }) {
  const t = useTranslations("admin.status");
  return (
    <span className={cn(base, "min-h-6", COLORS[status ?? "NONE"])}>
      {t(status ?? "NONE")}
    </span>
  );
}

/** RU KY EN with the colors of their statuses; each one opens the translation. */
export function TranslationMatrix({ node }: { node: TreeNode }) {
  const t = useTranslations("admin");
  return (
    <span className="flex gap-1">
      {LANGUAGES.map((locale) => {
        const status = node.translations[locale];
        const label = t("content.openTranslation", {
          title: node.title ?? node.slug,
          language: locale.toUpperCase(),
          status: t(`status.${status ?? "NONE"}`),
        });
        return (
          <Link
            key={locale}
            href={translationHref(node, locale)}
            aria-label={label}
            title={label}
            className={cn(
              base,
              "focus-visible:ring-ring/50 min-h-9 min-w-10 uppercase hover:opacity-80 focus-visible:ring-3 focus-visible:outline-none",
              COLORS[status ?? "NONE"],
            )}
          >
            {locale}
          </Link>
        );
      })}
    </span>
  );
}

export function StatusLegend() {
  return (
    <div className="flex flex-wrap gap-2">
      {([null, "DRAFT", "REVIEW", "PUBLISHED"] as const).map((status) => (
        <StatusBadge key={status ?? "NONE"} status={status} />
      ))}
    </div>
  );
}
