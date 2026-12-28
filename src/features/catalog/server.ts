import "server-only";
import { cache } from "react";
import {
  catalogGetCourse,
  catalogGetLesson,
  catalogGetTrack,
  catalogListTracks,
} from "@/gen/clients";
import type {
  CourseDetailDto,
  LessonDetailDto,
  TrackDetailDto,
  TrackSummaryDto,
} from "@/gen/types";
import { isApiError } from "@/lib/api/errors";
import { publicFetch, withSession } from "@/lib/api/server";
import type { AppLocale } from "@/i18n/routing";

// Server wrappers over the catalog endpoints. `cache()` makes generateMetadata and the page
// share one request. A 404 becomes `null` (the page calls notFound()); other errors reach error.tsx.

/** Public pages: no cookie, the API response is cached for 60 s. */
export const getTracksServer = cache(
  async (locale: AppLocale): Promise<TrackSummaryDto[]> => {
    const { data } = await catalogListTracks({
      query: { locale },
      ...publicFetch,
    });
    return data;
  },
);

export const getTrackServer = cache(
  async (slug: string, locale: AppLocale): Promise<TrackDetailDto | null> => {
    try {
      const { data } = await catalogGetTrack({
        path: { slug },
        query: { locale },
        ...publicFetch,
      });
      return data;
    } catch (error) {
      if (isApiError(error) && error.status === 404) return null;
      throw error;
    }
  },
);

/** The outline of a course for public pages (the home page): no cookie, so no lesson states. */
export const getCourseOutlineServer = cache(
  async (slug: string, locale: AppLocale): Promise<CourseDetailDto | null> => {
    try {
      const { data } = await catalogGetCourse({
        path: { slug },
        query: { locale },
        ...publicFetch,
      });
      return data;
    } catch (error) {
      if (isApiError(error) && error.status === 404) return null;
      throw error;
    }
  },
);

/** Dynamic pages: the session cookie is forwarded, so lesson states come back for the visitor. */
export const getCourseServer = cache(
  async (slug: string, locale: AppLocale): Promise<CourseDetailDto | null> => {
    try {
      const { data } = await catalogGetCourse({
        path: { slug },
        query: { locale },
        ...(await withSession()),
      });
      return data;
    } catch (error) {
      if (isApiError(error) && error.status === 404) return null;
      throw error;
    }
  },
);

export type LessonResult =
  { kind: "ok"; lesson: LessonDetailDto } | { kind: "purchase-required" };

export const getLessonServer = cache(
  async (
    courseSlug: string,
    lessonSlug: string,
    locale: AppLocale,
  ): Promise<LessonResult | null> => {
    try {
      const { data } = await catalogGetLesson({
        path: { courseSlug, lessonSlug },
        query: { locale },
        ...(await withSession()),
      });
      return { kind: "ok", lesson: data };
    } catch (error) {
      if (isApiError(error)) {
        if (error.status === 404) return null;
        if (error.code === "COURSE_NOT_PURCHASED")
          return { kind: "purchase-required" };
      }
      throw error;
    }
  },
);
