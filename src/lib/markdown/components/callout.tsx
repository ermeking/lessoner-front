import { Info, Lightbulb, TriangleAlert, type LucideIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { cn } from "@/shared/lib/utils";
import type { CalloutType } from "../remark-callouts";

const VARIANTS: Record<CalloutType, { icon: LucideIcon; className: string }> = {
  note: { icon: Info, className: "border-sky-500/40 bg-sky-500/5 [&_svg]:text-sky-600 dark:[&_svg]:text-sky-400" },
  tip: { icon: Lightbulb, className: "border-emerald-500/40 bg-emerald-500/5 [&_svg]:text-emerald-600 dark:[&_svg]:text-emerald-400" },
  warning: { icon: TriangleAlert, className: "border-amber-500/50 bg-amber-500/10 [&_svg]:text-amber-600 dark:[&_svg]:text-amber-400" },
};

export function Callout({ type, children }: { type: CalloutType; children: ReactNode }) {
  const t = useTranslations("markdown.callout");
  const { icon: Icon, className } = VARIANTS[type];
  return (
    <aside data-callout={type} className={cn("my-6 rounded-lg border-l-4 px-4 py-3", className)}>
      <p className="mb-1 flex items-center gap-2 text-sm font-semibold">
        <Icon className="size-4 shrink-0" aria-hidden />
        {t(type)}
      </p>
      <div className="[&>*:first-child]:mt-0 [&>*:last-child]:mb-0">{children}</div>
    </aside>
  );
}
