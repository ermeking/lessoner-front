import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Button } from "@/shared/ui/button";

export default async function NotFound() {
  const t = await getTranslations();

  return (
    <div className="mx-auto flex max-w-xl flex-col items-start gap-4 px-4 py-16">
      <h1 className="text-2xl font-semibold text-balance">
        {t("errors.NOT_FOUND")}
      </h1>
      <Button asChild className="min-h-11 px-5 text-base">
        <Link href="/">{t("common.backHome")}</Link>
      </Button>
    </div>
  );
}
