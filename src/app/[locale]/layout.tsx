import type { Metadata } from "next";
import { JetBrains_Mono, Onest, Rubik } from "next/font/google";
import { NextIntlClientProvider, hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { routing } from "@/i18n/routing";
import { ThemeProvider } from "@/shared/ui/theme-provider";
import { Toaster } from "@/shared/ui/toaster";
import { Header } from "@/shared/layout/header";
import { Footer } from "@/shared/layout/footer";
import { QueryProvider } from "@/lib/api/query-provider";
import { getSiteUrl } from "@/shared/lib/seo";
import "../globals.css";

// Kyrgyz letters (ө, ү, ң) live in cyrillic-ext; captions are set in the mono face, so it needs them too.
const onest = Onest({
  variable: "--font-sans",
  subsets: ["latin", "cyrillic", "cyrillic-ext"],
});

const rubik = Rubik({
  variable: "--font-display",
  subsets: ["latin", "cyrillic", "cyrillic-ext"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin", "cyrillic", "cyrillic-ext"],
});

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

type Props = {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "seo" });
  const tc = await getTranslations({ locale, namespace: "common" });
  const brand = tc("brand");

  return {
    metadataBase: getSiteUrl(),
    applicationName: brand,
    title: {
      default: t("defaultTitle"),
      template: `%s — ${brand}`,
    },
    description: t("defaultDescription"),
  };
}

export default async function LocaleLayout({ children, params }: Props) {
  const { locale } = await params;

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  setRequestLocale(locale);

  return (
    <html
      lang={locale}
      className={`${onest.variable} ${rubik.variable} ${jetbrainsMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="bg-background text-foreground flex min-h-full flex-col">
        <NextIntlClientProvider locale={locale}>
          <ThemeProvider
            attribute="class"
            defaultTheme="system"
            enableSystem
            disableTransitionOnChange
          >
            <QueryProvider>
              <Header />
              <main className="flex-1">{children}</main>
              <Footer />
              <Toaster />
            </QueryProvider>
          </ThemeProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
