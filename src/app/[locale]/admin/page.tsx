import { getTranslations } from "next-intl/server";

// The sections come with WEB-11 and WEB-12.
export default async function Page() {
  const t = await getTranslations("nav");
  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="text-3xl font-semibold tracking-tight">{t("admin")}</h1>
    </div>
  );
}
