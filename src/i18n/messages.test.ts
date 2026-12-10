import { describe, expect, it } from "vitest";
import { locales } from "./routing";
import en from "../../messages/en.json";
import ky from "../../messages/ky.json";
import ru from "../../messages/ru.json";

const MESSAGES = { ru, ky, en };

/** `{ a: { b: "x" } }` → `{ "a.b": "x" }` */
function flatten(tree: object, prefix = ""): Record<string, string> {
  return Object.entries(tree).reduce<Record<string, string>>(
    (acc, [key, value]) => {
      const path = prefix ? `${prefix}.${key}` : key;
      if (typeof value === "string") acc[path] = value;
      else Object.assign(acc, flatten(value as object, path));
      return acc;
    },
    {},
  );
}

/** Names of the ICU arguments in a message: "{count, plural, …}" and "{name}" → ["count"], ["name"]. */
function argumentNames(message: string): string[] {
  const names = new Set<string>();
  // Top-level arguments only: a plural branch such as "{# урок}" has no name.
  let depth = 0;
  let start = -1;
  for (let i = 0; i < message.length; i++) {
    if (message[i] === "{") {
      if (depth === 0) start = i + 1;
      depth++;
    } else if (message[i] === "}") {
      depth--;
      if (depth === 0) {
        const name = message.slice(start, i).split(",")[0].trim();
        if (/^[A-Za-z_]\w*$/.test(name)) names.add(name);
      }
    }
  }
  return [...names].sort();
}

const flat = Object.fromEntries(
  locales.map((locale) => [locale, flatten(MESSAGES[locale])]),
);

describe("messages: ru, ky and en have the same keys", () => {
  it.each(locales.filter((l) => l !== "ru"))(
    "%s has exactly the keys of ru",
    (locale) => {
      const ruKeys = Object.keys(flat.ru).sort();
      const keys = Object.keys(flat[locale]).sort();
      expect({
        missing: ruKeys.filter((k) => !keys.includes(k)),
        extra: keys.filter((k) => !ruKeys.includes(k)),
      }).toEqual({ missing: [], extra: [] });
    },
  );

  it.each(locales)("%s has no empty strings", (locale) => {
    const empty = Object.entries(flat[locale])
      .filter(([, value]) => value.trim() === "")
      .map(([key]) => key);
    expect(empty).toEqual([]);
  });

  it.each(locales.filter((l) => l !== "ru"))(
    "%s uses the same placeholders as ru in every message",
    (locale) => {
      const differing = Object.keys(flat.ru)
        .filter(
          (key) =>
            flat[locale][key] !== undefined &&
            argumentNames(flat.ru[key]).join() !==
              argumentNames(flat[locale][key]).join(),
        )
        .map((key) => key);
      expect(differing).toEqual([]);
    },
  );
});

describe("argumentNames (the helper of this test)", () => {
  it.each([
    ["Привет, {name}!", ["name"]],
    ["{count, plural, one {# урок} other {# урока}}", ["count"]],
    ["{price, number} сом", ["price"]],
    ["© {year}", ["year"]],
    ["без аргументов", []],
  ])("%s", (message, expected) => {
    expect(argumentNames(message)).toEqual(expected);
  });
});
