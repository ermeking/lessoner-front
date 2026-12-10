import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import type { AppLocale } from "@/i18n/routing";
import { getCourseServer, getLessonServer } from "@/features/catalog/server";
import { LessonPage } from "@/features/lesson/lesson-page";
import { PurchaseGate } from "@/features/lesson/purchase-gate";
import { buildAlternates, excerpt } from "@/shared/lib/seo";

type Props = {
  params: Promise<{ locale: AppLocale; course: string; lesson: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, course, lesson } = await params;
  const result = await getLessonServer(course, lesson, locale);
  if (!result) return {};

  // A paid lesson without access is not for search engines (docs/ARCHITECTURE-FRONTEND.md, section 13).
  if (result.kind === "purchase-required") {
    const courseData = await getCourseServer(course, locale);
    return {
      title: courseData?.title,
      robots: { index: false, follow: false },
    };
  }

  const data = result.lesson;
  return {
    title: `${data.title} — ${data.course.title}`,
    description: excerpt(data.body),
    alternates: buildAlternates(`/courses/${course}/${lesson}`, locale),
  };
}

export default async function Page({ params }: Props) {
  const { locale, course, lesson } = await params;
  setRequestLocale(locale);

  const [result, courseData] = await Promise.all([
    getLessonServer(course, lesson, locale),
    getCourseServer(course, locale),
  ]);
  if (!result || !courseData) notFound();

  if (result.kind === "purchase-required")
    return <PurchaseGate course={courseData} />;
  return <LessonPage lesson={result.lesson} course={courseData} />;
}
