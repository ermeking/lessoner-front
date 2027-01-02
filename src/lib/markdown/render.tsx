import { toJsxRuntime, type Components } from "hast-util-to-jsx-runtime";
import Image from "next/image";
import type { ReactElement } from "react";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
import { Say } from "@/features/speech/say";
import { Callout } from "./components/callout";
import { CopyButton } from "./components/copy-button";
import { Heading } from "./components/heading";
import { markdownToHast } from "./pipeline";
import { CALLOUT_TYPES, type CalloutType } from "./remark-callouts";

type ElementProps<T extends keyof React.JSX.IntrinsicElements> = React.JSX.IntrinsicElements[T];
type WithData<T, K extends string> = T & { [key in K]?: string };

const components: Partial<Components> = {
  h1: ({ ...props }: ElementProps<"h1">) => <Heading level={2} {...props} />,
  h2: ({ ...props }: ElementProps<"h2">) => <Heading level={2} {...props} />,
  h3: ({ ...props }: ElementProps<"h3">) => <Heading level={3} {...props} />,
  aside: ({ children, ...props }: ElementProps<"aside">) => {
    const type = (props as WithData<typeof props, "data-callout">)["data-callout"];
    if (type && (CALLOUT_TYPES as readonly string[]).includes(type)) {
      return <Callout type={type as CalloutType}>{children}</Callout>;
    }
    return <aside {...props}>{children}</aside>;
  },
  span: ({ children, ...props }: ElementProps<"span">) => {
    const phrase = (props as WithData<typeof props, "data-say">)["data-say"];
    return phrase ? <Say phrase={phrase}>{children}</Say> : <span {...props}>{children}</span>;
  },
  pre: ({ children, ...props }: ElementProps<"pre">) => {
    const { "data-code": code = "", ...preProps } = props as WithData<typeof props, "data-code">;
    return (
      <div className="relative my-6">
        <pre {...preProps} className={`${preProps.className ?? ""} overflow-x-auto rounded-lg border border-border p-4 pr-14 text-sm`}>
          {children}
        </pre>
        <CopyButton code={code} />
      </div>
    );
  },
  table: ({ ...props }: ElementProps<"table">) => (
    <div className="my-6 overflow-x-auto" tabIndex={0}>
      <table {...props} />
    </div>
  ),
  img: ({ src, alt }: ElementProps<"img">) =>
    typeof src === "string" ? (
      <Image
        src={src}
        alt={alt ?? ""}
        width={0}
        height={0}
        sizes="(max-width: 768px) 100vw, 720px"
        loading="lazy"
        // Lesson images come from /media with unknown sizes; served as they are, not resized.
        unoptimized
        className="my-6 h-auto w-full rounded-lg"
      />
    ) : null,
  a: ({ href, children, ...props }: ElementProps<"a">) => {
    // Sanitizing removes unsafe hrefs (javascript: …); what is left is plain text.
    if (!href) return <span>{children}</span>;
    const external = typeof href === "string" && /^https?:\/\//.test(href);
    return (
      <a href={href} {...props} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
        {children}
      </a>
    );
  },
};

/** Markdown → React elements. The only way content Markdown reaches the UI. */
export async function renderMarkdown(source: string): Promise<ReactElement> {
  const hast = await markdownToHast(source);
  return toJsxRuntime(hast, { Fragment, jsx, jsxs, components }) as ReactElement;
}
