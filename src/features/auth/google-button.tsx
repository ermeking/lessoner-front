import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/shared/ui/button";

/** A plain link: the API answers with a redirect to Google. */
export function GoogleButton({ next }: { next: string }) {
  const t = useTranslations("auth");
  const locale = useLocale();
  if (process.env.NEXT_PUBLIC_GOOGLE_LOGIN !== "true") return null;

  const redirect = encodeURIComponent(`/${locale}${next === "/" ? "" : next}`);
  return (
    <Button asChild variant="outline" className="min-h-11 w-full text-base">
      <a href={`/api/v1/auth/google?redirect=${redirect}`}>{t("google")}</a>
    </Button>
  );
}
