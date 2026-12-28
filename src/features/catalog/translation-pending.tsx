import { Info } from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/shared/lib/utils";

/**
 * Shown when the API returned the Russian text because the requested translation is not published
 * (`isFallback: true`, docs/DOMAIN-SHARED.md section 3).
 */
export function TranslationPending({
  variant = "banner",
  className,
}: {
  variant?: "banner" | "badge";
  className?: string;
}) {
  const t = useTranslations("common");

  if (variant === "badge") {
    return (
      <span
        className={cn(
          "border-border text-muted-foreground inline-flex w-fit items-center rounded-sm border px-2 py-0.5 font-mono text-xs",
          className,
        )}
      >
        {t("translationPending")}
      </span>
    );
  }

  return (
    <div
      role="status"
      className={cn(
        "border-border bg-muted flex items-start gap-3 rounded-lg border px-4 py-3 text-sm",
        className,
      )}
    >
      <Info
        className="text-muted-foreground mt-0.5 size-4 shrink-0"
        aria-hidden
      />
      <p>
        <span className="font-medium">{t("translationPending")}.</span>{" "}
        <span className="text-muted-foreground">
          {t("translationPendingHint")}
        </span>
      </p>
    </div>
  );
}
