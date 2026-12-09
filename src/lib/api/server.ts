import "server-only";
import { cookies } from "next/headers";

const SESSION_COOKIE = "sid";

/**
 * Request options that forward the visitor's session cookie to edu-api.
 * For dynamic server pages only: reading cookies opts the page out of caching.
 *
 *   const { data } = await catalogGetCourse({ path: { slug }, ...(await withSession()) });
 */
export async function withSession(): Promise<{ sessionCookie?: string; cache: "no-store" }> {
  const sid = (await cookies()).get(SESSION_COOKIE)?.value;
  return { cache: "no-store", ...(sid ? { sessionCookie: `${SESSION_COOKIE}=${sid}` } : {}) };
}

/** Request options for cacheable public pages: no cookie, revalidated every 60 s. */
export const publicFetch = { next: { revalidate: 60 } } as const;
