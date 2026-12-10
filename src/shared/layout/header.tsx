import { BookOpen, GraduationCap } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Button } from "@/shared/ui/button";
import { LocaleSwitcher } from "@/shared/ui/locale-switcher";
import { ThemeToggle } from "@/shared/ui/theme-toggle";

export async function Header() {
  const t = await getTranslations("nav");

  return (
    <header className="border-border border-b">
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-1 px-4 sm:gap-4">
        <Link
          href="/"
          aria-label={t("home")}
          className="text-foreground flex min-h-11 min-w-11 items-center justify-center rounded-md"
        >
          <GraduationCap className="size-6" />
        </Link>
        <nav aria-label={t("catalog")} className="flex-1">
          <Link
            href="/tracks"
            aria-label={t("catalog")}
            className="text-muted-foreground hover:bg-muted hover:text-foreground flex min-h-11 w-fit items-center gap-2 rounded-md px-2 text-sm font-medium transition-colors sm:px-3"
          >
            <BookOpen className="size-5 sm:size-4" aria-hidden />
            <span className="hidden sm:inline">{t("catalog")}</span>
          </Link>
        </nav>
        <div className="flex items-center gap-1">
          <LocaleSwitcher />
          <ThemeToggle />
          <Button asChild size="sm" className="ml-1 min-h-11">
            <Link href="/login">{t("login")}</Link>
          </Button>
        </div>
      </div>
    </header>
  );
}
