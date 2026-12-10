import { describe, expect, it } from "vitest";
import type {
  CourseDetailDto,
  LessonOutlineDto,
  LessonStateKey,
} from "@/gen/types";
import { pickPreviewLesson, pickStartLesson } from "./course-actions";

function lesson(
  slug: string,
  state: LessonStateKey | null,
  isPreview = false,
): LessonOutlineDto {
  return {
    id: slug,
    slug,
    title: slug,
    minutes: null,
    isPreview,
    isFallback: false,
    state,
  };
}

function course(lessons: LessonOutlineDto[][]): CourseDetailDto {
  return {
    slug: "c",
    level: "JUNIOR",
    access: "FREE",
    price: 0,
    currency: "KGS",
    coverUrl: null,
    title: "C",
    shortDescription: "",
    isFallback: false,
    lessonsCount: lessons.flat().length,
    description: "",
    hasAccess: true,
    modules: lessons.map((items, i) => ({
      slug: `m${i}`,
      title: `M${i}`,
      isFallback: false,
      lessons: items,
    })),
  };
}

describe("pickStartLesson", () => {
  it("returns null for a course without lessons", () => {
    expect(pickStartLesson(course([[]]))).toBeNull();
  });

  it("starts from the first lesson for a guest", () => {
    const c = course([[lesson("a", null), lesson("b", null)]]);
    expect(pickStartLesson(c)).toEqual({ slug: "a", resume: false });
  });

  it("continues from the first available lesson after completed ones", () => {
    const c = course([
      [lesson("a", "COMPLETED"), lesson("b", "AVAILABLE")],
      [lesson("c", "LOCKED")],
    ]);
    expect(pickStartLesson(c)).toEqual({ slug: "b", resume: true });
  });

  it("falls back to the first lesson when everything is completed", () => {
    const c = course([[lesson("a", "COMPLETED"), lesson("b", "COMPLETED")]]);
    expect(pickStartLesson(c)).toEqual({ slug: "a", resume: true });
  });
});

describe("pickPreviewLesson", () => {
  it("finds the first preview lesson across modules", () => {
    const c = course([
      [lesson("a", "NO_ACCESS")],
      [lesson("b", null, true), lesson("c", null, true)],
    ]);
    expect(pickPreviewLesson(c)?.slug).toBe("b");
  });

  it("returns null when there is no preview lesson", () => {
    expect(pickPreviewLesson(course([[lesson("a", null)]]))).toBeNull();
  });
});
