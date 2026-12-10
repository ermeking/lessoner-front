import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import type { AppLocale } from "@/i18n/routing";
import { CoursePage } from "@/features/catalog/course-page";
import { getCourseServer } from "@/features/catalog/server";
import { buildAlternates } from "@/shared/lib/seo";

type Props = { params: Promise<{ locale: AppLocale; course: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, course } = await params;
  const data = await getCourseServer(course, locale);
  if (!data) return {};
  return {
    title: data.title,
    description: data.shortDescription,
    alternates: buildAlternates(`/courses/${course}`, locale),
  };
}

export default async function Page({ params }: Props) {
  const { locale, course } = await params;
  setRequestLocale(locale);
  const data = await getCourseServer(course, locale);
  if (!data) notFound();
  return <CoursePage course={data} />;
}
