"use client";

import { useLocale, useTranslations } from "next-intl";
import { useQueryClient } from "@tanstack/react-query";
import { useMe } from "@/features/auth/use-me";
import { authMeQueryKey, useUsersUpdateMe } from "@/gen/hooks";
import { Link, usePathname } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { cn } from "@/shared/lib/utils";

export function LocaleSwitcher() {
  const pathname = usePathname();
  const activeLocale = useLocale();
  const t = useTranslations("nav");
  const me = useMe();
  const queryClient = useQueryClient();
  // Letters come in the language of the profile, so it follows the choice made here. If saving
  // fails, the page still changes its language: that is what was asked for.
  const { mutate: saveLocale } = useUsersUpdateMe({
    mutation: {
      onSuccess: (user) => queryClient.setQueryData(authMeQueryKey(), user),
    },
  });

  return (
    <div
      role="group"
      aria-label={t("changeLanguage")}
      className="flex items-center"
    >
      {routing.locales.map((locale) => (
        <Link
          key={locale}
          href={pathname}
          locale={locale}
          onClick={() => {
            if (me && me.locale !== locale) saveLocale({ body: { locale } });
          }}
          aria-current={locale === activeLocale ? "true" : undefined}
          className={cn(
            "flex min-h-11 min-w-9 items-center justify-center px-2 font-mono text-xs uppercase underline-offset-8 sm:min-w-11",
            locale === activeLocale
              ? "text-foreground font-bold underline decoration-2"
              : "text-muted-foreground hover:text-foreground hover:underline",
          )}
        >
          {locale}
        </Link>
      ))}
    </div>
  );
}
