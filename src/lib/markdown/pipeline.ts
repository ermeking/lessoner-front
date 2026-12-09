import rehypeShikiFromHighlighter from "@shikijs/rehype/core";
import type { Root as HastRoot } from "hast";
import rehypeSanitize from "rehype-sanitize";
import rehypeSlug from "rehype-slug";
import remarkDirective from "remark-directive";
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import { unified } from "unified";
import { CODE_THEMES, getHighlighter } from "./highlighter";
import { remarkCallouts } from "./remark-callouts";
import { sanitizeSchema } from "./sanitize-schema";

/**
 * Markdown → sanitized hast (docs/ARCHITECTURE-FRONTEND.md, section 8).
 * Order matters: sanitize before slug and Shiki, so only our own plugins add ids and styles.
 */
export async function markdownToHast(source: string): Promise<HastRoot> {
  // HighlighterCore is the runtime type rehype-shiki expects; only the generic typing differs.
  const highlighter = (await getHighlighter()) as unknown as Parameters<
    typeof rehypeShikiFromHighlighter
  >[0];
  const processor = unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkDirective)
    .use(remarkCallouts)
    // Raw HTML in the source is dropped here (allowDangerousHtml stays false).
    .use(remarkRehype)
    .use(rehypeSanitize, sanitizeSchema)
    .use(rehypeSlug)
    .use(rehypeShikiFromHighlighter, highlighter, {
      themes: CODE_THEMES,
      defaultColor: false,
      fallbackLanguage: "text",
      // Keeps the raw code on <pre> for the copy button.
      transformers: [
        {
          pre(node) {
            node.properties["dataCode"] = this.source;
          },
        },
      ],
    });

  const mdast = processor.parse(source);
  return (await processor.run(mdast)) as HastRoot;
}
