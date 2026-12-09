import { cn } from "@/shared/lib/utils";
import { renderMarkdown } from "./render";

/** Server component: renders content Markdown with the lesson typography. */
export async function Markdown({ source, className }: { source: string; className?: string }) {
  const content = await renderMarkdown(source);
  return <div className={cn("prose-content", className)}>{content}</div>;
}
