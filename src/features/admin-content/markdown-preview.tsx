"use client";

import { useDeferredValue, useEffect, useState, type ReactNode } from "react";
import { renderMarkdown } from "@/lib/markdown/render";

/** The same renderer as on the site, so the reviewer sees what the student will see. */
export function MarkdownPreview({ source }: { source: string }) {
  const [content, setContent] = useState<ReactNode>(null);
  const deferred = useDeferredValue(source);
  useEffect(() => {
    let current = true;
    void renderMarkdown(deferred).then((node) => {
      if (current) setContent(node);
    });
    return () => {
      current = false;
    };
  }, [deferred]);
  return <div className="prose-content">{content}</div>;
}
