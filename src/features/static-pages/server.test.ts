import { beforeEach, describe, expect, it, vi } from "vitest";
import { locales } from "@/i18n/routing";
import { STATIC_PAGES, isStaticPage } from "./pages";

vi.mock("server-only", () => ({}));

// The real files are read by the first block; the second block replaces the file system.
describe("content/pages: every page exists in every language", () => {
  it.each(
    STATIC_PAGES.flatMap((slug) =>
      locales.map((locale) => [locale, slug] as const),
    ),
  )("%s/%s.md is not empty", async (locale, slug) => {
    const { getStaticPage } = await import("./server");
    const page = await getStaticPage(locale, slug);
    expect(page).not.toBeNull();
    expect(page?.isFallback).toBe(false);
    expect(page?.source.trim().length).toBeGreaterThan(0);
  });

  it.each(locales)(
    "%s: terms and privacy say that they are placeholders",
    async (locale) => {
      const { getStaticPage } = await import("./server");
      for (const slug of ["terms", "privacy"] as const) {
        const page = await getStaticPage(locale, slug);
        expect(page?.source).toMatch(/^:::warning/);
      }
    },
  );
});

describe("getStaticPage: fallback to Russian", () => {
  beforeEach(() => {
    vi.resetModules();
  });

  const withFiles = async (files: Record<string, string>) => {
    const readFile = vi.fn(async (file: string) => {
      const key = Object.keys(files).find((k) => file.endsWith(k));
      if (key === undefined) {
        throw Object.assign(new Error("ENOENT"), { code: "ENOENT" });
      }
      return files[key];
    });
    vi.doMock("node:fs/promises", () => ({ readFile, default: { readFile } }));
    return (await import("./server")).getStaticPage;
  };

  it("a missing translation returns the Russian text with isFallback", async () => {
    const getStaticPage = await withFiles({ "ru/about.md": "русский" });
    expect(await getStaticPage("ky", "about")).toEqual({
      source: "русский",
      isFallback: true,
    });
  });

  it("an existing translation is returned as is", async () => {
    const getStaticPage = await withFiles({
      "ru/about.md": "русский",
      "en/about.md": "english",
    });
    expect(await getStaticPage("en", "about")).toEqual({
      source: "english",
      isFallback: false,
    });
  });

  it("no Russian file either: the page does not exist", async () => {
    const getStaticPage = await withFiles({});
    expect(await getStaticPage("ru", "faq")).toBeNull();
    expect(await getStaticPage("en", "faq")).toBeNull();
  });

  it("a read error other than ENOENT is not hidden", async () => {
    const readFile = vi.fn(async () => {
      throw Object.assign(new Error("denied"), { code: "EACCES" });
    });
    vi.doMock("node:fs/promises", () => ({ readFile, default: { readFile } }));
    const { getStaticPage } = await import("./server");
    await expect(getStaticPage("ru", "about")).rejects.toThrow("denied");
  });
});

describe("isStaticPage", () => {
  it.each(["about", "faq", "terms", "privacy"])("%s is a page", (slug) => {
    expect(isStaticPage(slug)).toBe(true);
  });

  it.each(["login", "tracks", "", "About", "constructor", "../about"])(
    "%j is not",
    (slug) => {
      expect(isStaticPage(slug)).toBe(false);
    },
  );
});
