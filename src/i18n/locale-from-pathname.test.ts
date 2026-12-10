import { describe, expect, it } from "vitest";
import { localeFromPathname } from "./locale-from-pathname";

describe("localeFromPathname", () => {
  it.each([
    ["/ky/courses/js", "ky"],
    ["/en", "en"],
    ["/ru/about", "ru"],
    ["/en/", "en"],
  ])("%s → %s", (pathname, expected) => {
    expect(localeFromPathname(pathname)).toBe(expected);
  });

  it.each(["/", "", "/de/about", "/kyx/about", "/about", null])(
    "%j → ru (language by default)",
    (pathname) => {
      expect(localeFromPathname(pathname)).toBe("ru");
    },
  );
});
