import { useTranslations } from "next-intl";
import type { CourseAccessKey } from "@/gen/types";
import { cn } from "@/shared/lib/utils";

/** "Free" or the course price ("100 som"). The price is whatever the API sends. */
export function AccessBadge({
  access,
  price,
  className,
}: {
  access: CourseAccessKey;
  price: number;
  className?: string;
}) {
  const t = useTranslations("catalog");
  const free = access === "FREE";

  return (
    <span
      className={cn(
        "inline-flex w-fit items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
        free
          ? "bg-primary text-primary-foreground"
          : "bg-secondary text-secondary-foreground",
        className,
      )}
    >
      {free ? t("free") : t("price", { price })}
    </span>
  );
}
