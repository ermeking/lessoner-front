import { Circle, CircleCheck, Lock } from "lucide-react";
import { useTranslations } from "next-intl";
import type { LessonStateKey } from "@/gen/types";
import { cn } from "@/shared/lib/utils";

/**
 * Icon for a lesson row. `state` comes from the API (null for guests); the component only
 * chooses a picture, it does not decide who may read what.
 */
export function LessonStateIcon({
  state,
  className,
}: {
  state: LessonStateKey | null;
  className?: string;
}) {
  const t = useTranslations("lesson.state");

  if (state === "COMPLETED") {
    return (
      <>
        <CircleCheck
          className={cn("text-primary size-5", className)}
          aria-hidden
        />
        <span className="sr-only">{t("COMPLETED")}</span>
      </>
    );
  }
  if (state === "LOCKED" || state === "NO_ACCESS") {
    return (
      <>
        <Lock
          className={cn("text-muted-foreground size-5", className)}
          aria-hidden
        />
        <span className="sr-only">{t(state)}</span>
      </>
    );
  }
  return (
    <Circle
      className={cn("text-muted-foreground/60 size-5", className)}
      aria-hidden
    />
  );
}
