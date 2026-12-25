/** The static pages of the site; each one is a Markdown file in `content/pages/{locale}/{slug}.md`. */
export const STATIC_PAGES = ["about", "faq", "terms", "privacy"] as const;

export type StaticPageSlug = (typeof STATIC_PAGES)[number];

export function isStaticPage(value: string): value is StaticPageSlug {
  return (STATIC_PAGES as readonly string[]).includes(value);
}
