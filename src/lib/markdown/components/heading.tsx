import { Link2 } from "lucide-react";
import { useTranslations } from "next-intl";
import type { ComponentProps } from "react";

type Props = ComponentProps<"h2"> & { level: 2 | 3 };

/** A content heading with a hover anchor; `#` in content is reserved and rendered as `##`. */
export function Heading({ level, id, children, ...rest }: Props) {
  const t = useTranslations("markdown");
  const Tag = level === 2 ? "h2" : "h3";
  return (
    <Tag id={id} className="group scroll-mt-20" {...rest}>
      {children}
      {id && (
        <a
          href={`#${id}`}
          aria-label={t("headingLink")}
          className="ml-2 inline-flex align-middle text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100"
        >
          <Link2 className="size-4" aria-hidden />
        </a>
      )}
    </Tag>
  );
}
