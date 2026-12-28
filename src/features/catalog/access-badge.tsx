import { useTranslations } from "next-intl";
import type { CourseAccessKey } from "@/gen/types";
import { cn } from "@/shared/lib/utils";

/** "Free" or the course price ("100 som"), set as a caption. The price is whatever the API sends. */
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

  return (
    <span
      className={cn(
        "inline-flex w-fit items-center font-mono text-xs tracking-wide uppercase",
        access === "PAID" && "font-bold",
        className,
      )}
    >
      {access === "FREE" ? t("free") : t("price", { price })}
    </span>
  );
}
