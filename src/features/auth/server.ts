import "server-only";
import { notFound } from "next/navigation";
import { cache } from "react";
import { authMe } from "@/gen/clients";
import type { MeResponseDto } from "@/gen/types";
import { redirect } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { isApiError } from "@/lib/api/errors";
import { withSession } from "@/lib/api/server";

/** The signed-in user or null. A blocked user is a guest for the site: the API refuses him anyway. */
export const getMe = cache(async (): Promise<MeResponseDto | null> => {
  const session = await withSession();
  if (!session.sessionCookie) return null;
  try {
    return (await authMe(session)).data;
  } catch (error) {
    if (isApiError(error) && (error.status === 401 || error.status === 403))
      return null;
    throw error;
  }
});

/** For pages that need a user. A layout does not know its path, so every page names its own. */
export async function requireUser(
  locale: AppLocale,
  path: string,
): Promise<MeResponseDto> {
  const me = await getMe();
  if (!me)
    return redirect({
      href: { pathname: "/login", query: { next: path } },
      locale,
    });
  return me;
}

/** For the admin panel: a student gets a 404, as if the section did not exist. */
export async function requireStaff(locale: AppLocale): Promise<MeResponseDto> {
  const me = await requireUser(locale, "/admin");
  if (me.role === "STUDENT") notFound();
  return me;
}

/** For the sections of the admin panel that a reviewer does not have. */
export async function requireAdmin(locale: AppLocale): Promise<MeResponseDto> {
  const me = await requireStaff(locale);
  if (me.role !== "ADMIN") notFound();
  return me;
}
