import { defaultLocale, locales, type AppLocale } from "./routing";

/** The language in the first segment of an address ("/ky/courses/x" → "ky"), Russian if there is none. */
export function localeFromPathname(pathname: string | null): AppLocale {
  const first = pathname?.split("/")[1];
  return locales.find((locale) => locale === first) ?? defaultLocale;
}
