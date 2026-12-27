import { createTranslator } from "next-intl";
import { beforeEach, describe, expect, it, vi } from "vitest";
import ru from "../../../messages/ru.json";
import type { TestFailure } from "@/features/runner/types";
import { loadDraft, saveDraft } from "./draft";
import { failureMessage } from "./failure-message";

const t = createTranslator({
  locale: "ru",
  messages: ru,
  namespace: "exercise",
});

function text(failure: TestFailure): string {
  const message = failureMessage(failure);
  return "text" in message ? message.text : t(message.key, message.values);
}

const assertion = (matcher: string, not = false): TestFailure => ({
  type: "assertion",
  matcher,
  not,
  received: "4",
  expected: "5",
});

describe("failureMessage", () => {
  it.each([
    [assertion("toBe"), "Ожидалось 5, получено 4"],
    [assertion("toContain", true), "Ожидалось, что 4 не содержит 5"],
    [assertion("toHaveMagic"), "Проверка не прошла, получено 4"],
    [
      { type: "error", name: "TypeError", message: "x is not a function" },
      "TypeError: x is not a function",
    ],
  ] as [TestFailure, string][])("%j → %s", (failure, expected) => {
    expect(text(failure)).toBe(expected);
  });

  it("values with ICU symbols are shown as they are", () => {
    expect(
      text({ ...assertion("toBe"), received: "{ a: '1' }" } as TestFailure),
    ).toBe("Ожидалось 5, получено { a: '1' }");
  });
});

describe("draft", () => {
  beforeEach(() => localStorage.clear());

  it("is kept while it differs from the starter code", () => {
    saveDraft("id", "mine", "starter");
    expect(loadDraft("id")).toBe("mine");
    expect(localStorage.getItem("draft:id")).toBe("mine");
    saveDraft("id", "starter", "starter");
    expect(loadDraft("id")).toBeNull();
  });

  it("an empty editor is a draft too", () => {
    saveDraft("id", "", "starter");
    expect(loadDraft("id")).toBe("");
  });

  it("forbidden storage does not break the exercise", () => {
    const broken = vi
      .spyOn(Storage.prototype, "setItem")
      .mockImplementation(() => {
        throw new Error("QuotaExceededError");
      });
    expect(() => saveDraft("id", "mine", "starter")).not.toThrow();
    broken.mockRestore();
  });
});
