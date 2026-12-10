"use client";

import { usePathname } from "next/navigation";
import { localeFromPathname } from "@/i18n/locale-from-pathname";
import en from "../../messages/en.json";
import ky from "../../messages/ky.json";
import ru from "../../messages/ru.json";
import "./globals.css";

const MESSAGES = { ru, ky, en };

// Last resort: an error in the root layout itself, where there is no header, no theme and no
// next-intl provider. The text is read straight from the message files by the language in the address.
export default function GlobalError({
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  const locale = localeFromPathname(usePathname());
  const messages = MESSAGES[locale];

  return (
    <html lang={locale}>
      <body className="bg-background text-foreground">
        <div className="mx-auto flex max-w-xl flex-col items-start gap-4 px-4 py-16">
          <h1 className="text-2xl font-semibold text-balance">
            {messages.errors.INTERNAL_ERROR}
          </h1>
          <button
            type="button"
            onClick={reset}
            className="bg-primary text-primary-foreground min-h-11 rounded-md px-5 text-base font-medium"
          >
            {messages.common.retry}
          </button>
        </div>
      </body>
    </html>
  );
}
