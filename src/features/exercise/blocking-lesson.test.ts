import { describe, expect, it } from "vitest";
import type { CourseDetailDto, LessonStateKey } from "@/gen/types";
import { pickBlockingLesson } from "./blocking-lesson";

const course = (states: LessonStateKey[]) =>
  ({
    slug: "js",
    modules: [
      {
        lessons: states.map((state, i) => ({
          slug: `l${i}`,
          title: `L${i}`,
          state,
        })),
      },
    ],
  }) as unknown as CourseDetailDto;

describe("pickBlockingLesson", () => {
  it("a closed lesson leads to the available one, not just to the previous", () => {
    expect(
      pickBlockingLesson(
        course(["COMPLETED", "AVAILABLE", "LOCKED", "LOCKED"]),
        {
          slug: "l3",
          state: "LOCKED",
        },
      ),
    ).toEqual({ href: "/courses/js/l1", title: "L1" });
  });

  it.each(["AVAILABLE", "COMPLETED", null] as const)(
    "%s needs no link",
    (state) => {
      expect(
        pickBlockingLesson(course(["AVAILABLE"]), { slug: "l0", state }),
      ).toBeNull();
    },
  );
});
