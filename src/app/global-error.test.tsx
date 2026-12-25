import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import en from "../../messages/en.json";
import ky from "../../messages/ky.json";
import ru from "../../messages/ru.json";
import GlobalError from "./global-error";

const pathname = vi.hoisted(() => ({ current: "/" }));

vi.mock("next/navigation", () => ({
  usePathname: () => pathname.current,
}));

function render() {
  return renderToStaticMarkup(
    <GlobalError error={new Error("boom")} reset={() => {}} />,
  );
}

describe("GlobalError", () => {
  beforeEach(() => {
    pathname.current = "/";
  });

  it.each([
    ["/ru/courses", "ru", ru],
    ["/ky/tracks/frontend", "ky", ky],
    ["/en", "en", en],
  ] as const)(
    "%s: text and lang come from the address",
    (path, lang, messages) => {
      pathname.current = path;
      const html = render();

      expect(html).toContain(`<html lang="${lang}"`);
      expect(html).toContain(messages.errors.INTERNAL_ERROR);
      expect(html).toContain(messages.common.retry);
    },
  );

  it("falls back to the default language when the address has no language", () => {
    pathname.current = "/something";

    expect(render()).toContain(`<html lang="ru"`);
  });
});
