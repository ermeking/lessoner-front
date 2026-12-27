import { ArrowDown, ArrowUp, X } from "lucide-react";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { Button } from "@/shared/ui/button";
import { move } from "./entities";

/** Order with buttons: it works with a keyboard and on a tablet without drag and drop. */
export function SortableList<T extends { id: string }>({
  items,
  label,
  disabled,
  onReorder,
  onRemove,
  children,
}: {
  items: T[];
  label: (item: T) => string;
  disabled: boolean;
  onReorder: (items: T[]) => void;
  onRemove?: (item: T) => void;
  children: (item: T) => ReactNode;
}) {
  const t = useTranslations("admin.order");
  if (items.length === 0)
    return <p className="text-muted-foreground">{t("empty")}</p>;
  return (
    <ol className="border-border divide-border divide-y rounded-lg border">
      {items.map((item, index) => (
        <li key={item.id} className="flex items-center gap-1 pl-1">
          <Button
            variant="ghost"
            size="icon"
            className="size-10"
            aria-label={t("up", { title: label(item) })}
            disabled={disabled || index === 0}
            onClick={() => onReorder(move(items, index, -1))}
          >
            <ArrowUp aria-hidden />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="size-10"
            aria-label={t("down", { title: label(item) })}
            disabled={disabled || index === items.length - 1}
            onClick={() => onReorder(move(items, index, 1))}
          >
            <ArrowDown aria-hidden />
          </Button>
          {children(item)}
          {onRemove && (
            <Button
              variant="ghost"
              size="icon"
              className="mr-1 size-10"
              aria-label={t("remove", { title: label(item) })}
              disabled={disabled}
              onClick={() => onRemove(item)}
            >
              <X aria-hidden />
            </Button>
          )}
        </li>
      ))}
    </ol>
  );
}
