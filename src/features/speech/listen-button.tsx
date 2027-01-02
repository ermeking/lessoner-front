"use client";

import { Volume2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Button } from "@/shared/ui/button";
import { speak } from "./speak";

/** A phrase to write down by ear. Without a voice it is shown, or the exercise could not be solved. */
export function ListenButton({ phrase }: { phrase: string }) {
  const t = useTranslations("speech");
  const [silent, setSilent] = useState(false);
  return (
    <span className="inline-flex flex-wrap items-center gap-x-3 gap-y-1">
      <Button
        type="button"
        variant="outline"
        className="min-h-11 px-4 text-base"
        onClick={() => void speak(phrase).then((works) => setSilent(!works))}
      >
        <Volume2 aria-hidden />
        {t("listen")}
      </Button>
      {silent && (
        <span role="status" className="text-sm">
          <span className="text-muted-foreground">{t("unavailableText")}</span>{" "}
          <span lang="en">{phrase}</span>
        </span>
      )}
    </span>
  );
}
