import { describe, expect, it } from "vitest";
import { safeNextPath } from "./next-path";

describe("safeNextPath", () => {
  it.each([
    ["/courses/js/one", "/courses/js/one"],
    ["/ky/courses/js", "/courses/js"],
    ["/ru", "/"],
    ["/rust", "/rust"],
    ["/admin?x=1", "/admin?x=1"],
  ])("%s → %s", (next, expected) => {
    expect(safeNextPath(next)).toBe(expected);
  });

  it.each([
    undefined,
    ["/a", "/b"],
    "",
    "https://evil.example",
    "//evil.example",
    "/\\evil.example",
    "/ru//evil.example",
    "/ru/\\evil.example",
    "javascript:alert(1)",
    "/a\nb",
    `/${"a".repeat(600)}`,
  ])("%j → the dashboard", (next) => {
    expect(safeNextPath(next)).toBe("/dashboard");
  });
});
