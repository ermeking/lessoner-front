import { CourseCard } from "@/features/catalog/course-card";
import { getTracksServer, getTrackServer } from "@/features/catalog/server";
import type { AppLocale } from "@/i18n/routing";

const LIMIT = 4;

/** Free courses of all the tracks, in the order of the catalog. */
export async function FreeCourses({ locale }: { locale: AppLocale }) {
  const tracks = await getTracksServer(locale);
  const details = await Promise.all(
    tracks.map((track) => getTrackServer(track.slug, locale)),
  );
  // A course can be in several tracks.
  const courses = new Map(
    details
      .flatMap((track) => track?.courses ?? [])
      .filter((course) => course.access === "FREE")
      .map((course) => [course.slug, course]),
  );
  if (courses.size === 0) return null;
  return (
    <ul className="grid gap-4 sm:grid-cols-2">
      {[...courses.values()].slice(0, LIMIT).map((course) => (
        <li key={course.slug}>
          <CourseCard course={course} />
        </li>
      ))}
    </ul>
  );
}
