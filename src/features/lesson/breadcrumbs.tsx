import { ChevronRight } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";

type Props = {
  course: { slug: string; title: string };
  module?: { title: string };
  lessonTitle?: string;
};

export async function Breadcrumbs({ course, module, lessonTitle }: Props) {
  const t = await getTranslations("lesson");
  const tn = await getTranslations("nav");

  const items: { label: string; href?: string }[] = [
    { label: tn("catalog"), href: "/tracks" },
    { label: course.title, href: `/courses/${course.slug}` },
    ...(module ? [{ label: module.title }] : []),
    ...(lessonTitle ? [{ label: lessonTitle }] : []),
  ];

  return (
    <nav
      aria-label={t("breadcrumbs")}
      className="text-muted-foreground font-mono text-xs"
    >
      <ol className="flex flex-wrap items-center gap-x-1 gap-y-0.5">
        {items.map((item, index) => {
          const last = index === items.length - 1;
          return (
            <li
              key={`${index}-${item.label}`}
              className="flex min-w-0 items-center gap-1"
            >
              {item.href && !last ? (
                <Link
                  href={item.href}
                  className="hover:text-foreground py-1 hover:underline"
                >
                  {item.label}
                </Link>
              ) : (
                <span
                  aria-current={last ? "page" : undefined}
                  className={last ? "text-foreground" : undefined}
                >
                  {item.label}
                </span>
              )}
              {!last && (
                <ChevronRight className="size-3.5 shrink-0" aria-hidden />
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
