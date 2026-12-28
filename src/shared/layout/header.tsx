import { BookOpen, Mountain } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { AccountMenu } from "@/features/auth/account-menu";
import { LocaleSwitcher } from "@/shared/ui/locale-switcher";
import { ThemeToggle } from "@/shared/ui/theme-toggle";

export async function Header() {
  const t = await getTranslations("nav");
  const tc = await getTranslations("common");

  return (
    <header className="border-line border-b">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-1 px-4 sm:gap-4">
        <Link
          href="/"
          aria-label={t("home")}
          className="text-foreground font-heading flex min-h-11 min-w-11 items-center justify-center gap-2 text-xl font-extrabold tracking-tight"
        >
          <Mountain className="size-6" aria-hidden />
          <span className="hidden sm:inline">{tc("brand")}</span>
        </Link>
        <nav aria-label={t("catalog")} className="flex flex-1 sm:pl-4">
          <Link
            href="/tracks"
            aria-label={t("catalog")}
            className="text-foreground flex min-h-11 min-w-11 items-center justify-center px-2 text-sm font-medium underline-offset-4 hover:underline sm:w-fit"
          >
            <BookOpen className="size-5 sm:hidden" aria-hidden />
            <span className="hidden sm:inline">{t("catalog")}</span>
          </Link>
        </nav>
        <div className="flex items-center gap-1">
          <LocaleSwitcher />
          <ThemeToggle />
          <AccountMenu />
        </div>
      </div>
    </header>
  );
}
