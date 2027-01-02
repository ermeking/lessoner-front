"use client";

import { Volume2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState, type ReactNode } from "react";
import { speak } from "./speak";

/** `:say[Hello]` in a lesson: the phrase itself is the button that reads it aloud. */
export function Say({
  phrase,
  children,
}: {
  phrase: string;
  children: ReactNode;
}) {
  const t = useTranslations("speech");
  const [silent, setSilent] = useState(false);
  return (
    <>
      <button
        type="button"
        lang="en"
        title={t("listen")}
        onClick={() => void speak(phrase).then((works) => setSilent(!works))}
        className="hover:text-primary focus-visible:ring-ring cursor-pointer rounded-sm py-1 text-left font-medium underline decoration-dotted underline-offset-4 focus-visible:ring-2 focus-visible:outline-none"
      >
        {children}
        <Volume2
          className="text-muted-foreground ml-1 inline size-4 align-[-0.15em]"
          aria-hidden
        />
      </button>
      {silent && (
        <span role="status" className="text-muted-foreground ml-1 text-sm">
          {t("unavailable")}
        </span>
      )}
    </>
  );
}
