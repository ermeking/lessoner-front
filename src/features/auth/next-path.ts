import { locales } from "@/i18n/routing";

export const DEFAULT_NEXT = "/dashboard";

// The same rule as in edu-api: one leading slash and no "//host" or "/\host", which browsers read
// as another site.
const SAFE_PATH = /^\/(?![/\\])[^\s\u0000-\u001f\u007f]{0,500}$/;
const LOCALE_PREFIX = new RegExp(`^/(?:${locales.join("|")})(?=/|$)`);

/**
 * Where to go after signing in: a path of our site without the locale prefix.
 * Anything else, such as a full address of another site, gives the dashboard.
 */
export function safeNextPath(next: unknown): string {
  if (typeof next !== "string" || !SAFE_PATH.test(next)) return DEFAULT_NEXT;
  const path = next.replace(LOCALE_PREFIX, "") || "/";
  // "/ru//evil.example" becomes "//evil.example" without the prefix.
  return SAFE_PATH.test(path) ? path : DEFAULT_NEXT;
}

/** `/login?next=…`, without the parameter when it would be the default. */
export function authHref(page: "/login" | "/register", next: string) {
  return next === DEFAULT_NEXT ? page : { pathname: page, query: { next } };
}
