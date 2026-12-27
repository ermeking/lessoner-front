import { describe, expect, it } from "vitest";
import type { AdminTreeResponseDto } from "@/gen/types";
import { findNode, move, reviewQueue } from "./entities";

const none = { ru: null, ky: null, en: null };
const tree = {
  tracks: [
    {
      id: "t",
      slug: "t",
      title: "T",
      isPublished: true,
      position: 1,
      courseIds: [],
      translations: { ...none, en: "REVIEW" },
    },
  ],
  courses: [
    {
      id: "c",
      slug: "c",
      title: "C",
      isPublished: false,
      translations: { ...none, ru: "PUBLISHED" },
      modules: [
        {
          id: "m",
          slug: "m",
          title: "M",
          position: 1,
          translations: none,
          lessons: [
            {
              id: "l",
              slug: "l",
              title: "L",
              position: 1,
              translations: { ru: "REVIEW", ky: "REVIEW", en: "DRAFT" },
              exercises: [
                {
                  id: "e",
                  slug: "e",
                  title: null,
                  position: 1,
                  translations: { ...none, ky: "REVIEW" },
                },
              ],
            },
          ],
        },
      ],
    },
  ],
} as unknown as AdminTreeResponseDto;

describe("content tree", () => {
  it("finds an element with its path", () => {
    const node = findNode(tree, "exercises", "e");
    expect(node?.path.map((item) => item.slug)).toEqual(["c", "m", "l"]);
    expect(findNode(tree, "lessons", "e")).toBeUndefined();
  });

  it("the review queue keeps the order of the content", () => {
    expect(
      reviewQueue(tree).map(({ node, locale }) => `${node.slug}:${locale}`),
    ).toEqual(["t:en", "l:ru", "l:ky", "e:ky"]);
  });

  it("moves an element by one step and stops at the edges", () => {
    expect(move(["a", "b", "c"], 1, -1)).toEqual(["b", "a", "c"]);
    expect(move(["a", "b", "c"], 1, 1)).toEqual(["a", "c", "b"]);
    const items = ["a", "b"];
    expect(move(items, 0, -1)).toBe(items);
    expect(move(items, 1, 1)).toBe(items);
  });
});
