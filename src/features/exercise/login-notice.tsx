import { useTranslations } from "next-intl";
import { authHref } from "@/features/auth/next-path";
import { Link, usePathname } from "@/i18n/navigation";

export function LoginNotice() {
  const t = useTranslations("exercise");
  const pathname = usePathname();
  return (
    <p className="border-border bg-muted rounded-lg border px-4 py-3">
      {t.rich("guestNotice", {
        login: (chunks) => (
          <Link
            href={authHref("/login", pathname)}
            className="font-medium underline underline-offset-4"
          >
            {chunks}
          </Link>
        ),
      })}
    </p>
  );
}
