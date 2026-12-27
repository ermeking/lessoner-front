import type { ComponentProps } from "react";
import { cn } from "@/shared/lib/utils";

/** 16px text on phones: with a smaller one iOS zooms the page on focus. */
export const fieldClass =
  "border-input bg-background focus-visible:border-ring focus-visible:ring-ring/50 aria-invalid:border-destructive min-h-11 w-full rounded-lg border px-3 text-base transition-colors outline-none focus-visible:ring-3 disabled:opacity-50 dark:bg-input/30 md:text-sm";

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input className={cn(fieldClass, className)} {...props} />;
}
