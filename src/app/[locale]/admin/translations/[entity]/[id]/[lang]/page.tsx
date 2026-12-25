import { hasLocale } from "next-intl";
import { notFound } from "next/navigation";
import { isEntity } from "@/features/admin-content/entities";
import { TranslationPage } from "@/features/admin-content/translation-page";
import { locales } from "@/i18n/routing";

// `lang` is the language of the content; `locale` in the address is the language of the interface.
export default async function Page({
  params,
}: {
  params: Promise<{ entity: string; id: string; lang: string }>;
}) {
  const { entity, id, lang } = await params;
  if (!isEntity(entity) || !hasLocale(locales, lang)) notFound();
  return <TranslationPage key={id} entity={entity} id={id} locale={lang} />;
}
