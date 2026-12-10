import { describe, expect, it } from "vitest";
import { buildAlternates, excerpt } from "./seo";

describe("buildAlternates", () => {
  it("builds canonical and hreflang for every locale", () => {
    expect(buildAlternates("/courses/js", "ky")).toEqual({
      canonical: "/ky/courses/js",
      languages: {
        ru: "/ru/courses/js",
        ky: "/ky/courses/js",
        en: "/en/courses/js",
        "x-default": "/ru/courses/js",
      },
    });
  });

  it("has no trailing slash for the home page", () => {
    const alternates = buildAlternates("/", "en");
    expect(alternates.canonical).toBe("/en");
    expect(alternates.languages?.ru).toBe("/ru");
  });
});

describe("excerpt", () => {
  it("strips markdown and code blocks", () => {
    const md =
      "# Title\n\nSome **bold** text with a [link](https://x.y).\n\n```js\nconsole.log(1)\n```\n";
    expect(excerpt(md)).toBe("Title Some bold text with a link.");
  });

  it("cuts long text on a word boundary", () => {
    const text = "word ".repeat(100);
    const result = excerpt(text, 50);
    expect(result.length).toBeLessThanOrEqual(51);
    expect(result.endsWith("…")).toBe(true);
    expect(result).not.toMatch(/wor…$/);
  });
});
