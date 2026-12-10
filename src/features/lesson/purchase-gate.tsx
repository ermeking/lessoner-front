import { Lock } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { CourseDetailDto } from "@/gen/types";
import { AccessBadge } from "@/features/catalog/access-badge";
import { Button } from "@/shared/ui/button";
import { Breadcrumbs } from "./breadcrumbs";

/** Shown instead of the lesson text when the API answers 403 COURSE_NOT_PURCHASED. */
export async function PurchaseGate({ course }: { course: CourseDetailDto }) {
  const t = await getTranslations("lesson");
  const tc = await getTranslations("catalog");

  return (
    <div className="mx-auto max-w-2xl px-4 py-8 md:py-12">
      <Breadcrumbs course={course} />
      <div className="border-border bg-card mt-8 flex flex-col items-start gap-4 rounded-2xl border p-6 md:p-8">
        <span className="bg-secondary text-secondary-foreground flex size-12 items-center justify-center rounded-xl">
          <Lock className="size-6" aria-hidden />
        </span>
        <h1 className="text-2xl font-semibold tracking-tight text-balance md:text-3xl">
          {t("purchaseTitle")}
        </h1>
        <p className="text-muted-foreground">
          {t("purchaseText", { course: course.title })}
        </p>
        <AccessBadge access={course.access} price={course.price} />
        <div className="flex flex-wrap gap-3 pt-2">
          <Button size="lg" className="min-h-11 px-5 text-base" disabled>
            {tc("comingSoon")}
          </Button>
          <Button
            asChild
            size="lg"
            variant="outline"
            className="min-h-11 px-5 text-base"
          >
            <Link href={`/courses/${course.slug}`}>{t("purchaseBack")}</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
