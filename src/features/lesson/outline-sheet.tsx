"use client";

import { List } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState, type ReactNode } from "react";
import { Button } from "@/shared/ui/button";
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from "@/shared/ui/sheet";

/** Phone version of the course outline: a button that opens it in a slide-over panel. */
export function OutlineSheet({ children }: { children: ReactNode }) {
  const t = useTranslations("lesson");
  const [open, setOpen] = useState(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button
          variant="outline"
          className="min-h-11 gap-2 px-4 text-sm lg:hidden"
        >
          <List aria-hidden />
          {t("outlineTitle")}
        </Button>
      </SheetTrigger>
      <SheetContent closeLabel={t("outlineClose")} aria-describedby={undefined}>
        <div className="border-border border-b px-4 py-3 pr-16">
          <SheetTitle>{t("outlineTitle")}</SheetTitle>
        </div>
        {/* Close the panel when a lesson link inside it is followed. */}
        <div
          className="flex-1 overflow-y-auto p-2"
          onClick={(event) => {
            if ((event.target as HTMLElement).closest("a")) setOpen(false);
          }}
        >
          {children}
        </div>
      </SheetContent>
    </Sheet>
  );
}
