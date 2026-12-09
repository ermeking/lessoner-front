import { ApiError } from "./errors";

// The client every Kubb-generated function calls (docs/ARCHITECTURE-FRONTEND.md, section 5).
// In the browser it calls the same origin (`/api/*` is proxied to edu-api) and sends the
// session cookie. On the server it calls API_INTERNAL_URL; the session cookie is passed in
// explicitly as `sessionCookie` by `withSession()` from ./server, because next/headers is
// server-only and generated functions do not accept custom headers.

export type RequestConfig = {
  method: "GET" | "PUT" | "PATCH" | "POST" | "DELETE" | "OPTIONS" | "HEAD";
  url: string;
  baseURL?: string;
  headers?: object;
  path?: object;
  query?: object;
  cookies?: object;
  body?: unknown;
  signal?: AbortSignal;
  parseAs?: "json" | "text" | "blob" | "arrayBuffer" | "stream";
  contentType?: string | { request?: string; response?: string };
  throwOnError?: boolean;
  security?: unknown;
  styles?: object;
  /** Next.js data cache, for server components: `{ revalidate: 60 }`. */
  next?: { revalidate?: number | false; tags?: string[] };
  cache?: RequestCache;
  /** Server only: the visitor's session cookie to forward, set by `withSession()`. */
  sessionCookie?: string;
  client?: typeof client;
};

type DataShape = {
  body?: unknown;
  cookies?: unknown;
  headers?: unknown;
  path?: unknown;
  query?: unknown;
};

export type Options<
  TData extends DataShape,
  ThrowOnError extends boolean = true,
> = Omit<RequestConfig, keyof DataShape | "url" | "method"> &
  TData & { throwOnError?: ThrowOnError };

type SuccessCodes = "200" | "201" | "202" | "204" | "2xx";
type SuccessOf<TResponses> = TResponses[Extract<keyof TResponses, SuccessCodes>];

export type RequestResult<
  TResponses,
  ThrowOnError extends boolean = true,
> = ThrowOnError extends true
  ? { data: SuccessOf<TResponses>; error: undefined; response: Response }
  :
      | { data: SuccessOf<TResponses>; error: undefined; response: Response }
      | { data: undefined; error: ApiError; response: Response };

/** What a failed query or mutation hook rejects with. */
export type ResponseErrorConfig<TError = unknown> = ApiError<TError>;

const isBrowser = typeof window !== "undefined";

function resolveBaseURL(config: RequestConfig): string {
  if (config.baseURL) return config.baseURL;
  if (isBrowser) return window.location.origin;
  return process.env.API_INTERNAL_URL ?? "http://localhost:3000";
}

function buildURL(config: RequestConfig): URL {
  const path = { ...config.path } as Record<string, unknown>;
  const pathname = config.url.replace(/\{(\w+)\}/g, (_, key: string) =>
    encodeURIComponent(String(path[key])),
  );
  const url = new URL(pathname, resolveBaseURL(config));
  for (const [key, value] of Object.entries(config.query ?? {})) {
    for (const item of Array.isArray(value) ? value : [value]) {
      if (item !== undefined && item !== null) url.searchParams.append(key, String(item));
    }
  }
  return url;
}

async function readBody(response: Response): Promise<unknown> {
  if (response.status === 204) return undefined;
  const text = await response.text();
  if (!text) return undefined;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return text;
  }
}

async function send(config: RequestConfig) {
  const headers = new Headers(config.headers as HeadersInit | undefined);
  if (config.body !== undefined && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  // Browsers ignore a script-set Cookie header; on the server it carries the session.
  if (!isBrowser && config.sessionCookie) headers.set("Cookie", config.sessionCookie);

  const response = await fetch(buildURL(config), {
    method: config.method,
    headers,
    body: config.body === undefined ? undefined : JSON.stringify(config.body),
    signal: config.signal,
    // Same origin in the browser: the httpOnly session cookie goes with every request.
    credentials: isBrowser ? "include" : undefined,
    cache: config.cache,
    next: config.next,
  } as RequestInit & { next?: RequestConfig["next"] });

  const body = await readBody(response);
  if (response.ok) return { data: body, error: undefined, response };

  const error = ApiError.fromResponse(response.status, body);
  if (config.throwOnError ?? true) throw error;
  return { data: undefined, error, response };
}

// Generated functions pass their responses type and ThrowOnError.
export const client = <TResponses, ThrowOnError extends boolean = true>(
  config: RequestConfig,
) => send(config) as Promise<RequestResult<TResponses, ThrowOnError>>;
